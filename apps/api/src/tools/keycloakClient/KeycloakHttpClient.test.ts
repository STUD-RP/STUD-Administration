import assert from "node:assert/strict"
import crypto from "node:crypto"
import Bun from "bun"
import { afterEach, beforeEach, describe, it } from "bun:test"
import type { JWTPayload } from "jose"
import { exportJWK, generateKeyPair, SignJWT } from "jose"
import { KeycloakHttpClient } from "./KeycloakHttpClient.ts"

const ISSUER = "https://keycloak.example/auth/realms/studrp"
const WEB_URL = "https://admin.example"
const KEY_ID = "realm-key"
const USER_ID = "3f1c2a8e-7b6d-4e15-9c4a-1d2e3f4a5b6c"
const NONCE = "nonce-test"
const SERVICE_SECRET = "service-secret-test"
const REFRESH_TOKEN = "refresh-token-test"
const EXCHANGE = { code: "code-test", codeVerifier: "code-verifier-test", nonce: NONCE }

const { privateKey, publicKey } = await generateKeyPair("RS256")
const stranger = await generateKeyPair("RS256")
const REALM_KEYS = {
  keys: [{ ...(await exportJWK(publicKey)), kid: KEY_ID, alg: "RS256", use: "sig" }],
}

interface SignTokenInput {
  payload: JWTPayload
  algorithm?: "RS256" | "HS256"
  key?: Parameters<SignJWT["sign"]>[0]
}
const signToken = async (input: SignTokenInput): Promise<string> => {
  return await new SignJWT(input.payload)
    .setProtectedHeader({ alg: input.algorithm ?? "RS256", kid: KEY_ID })
    .sign(input.key ?? privateKey)
}

const getSecondsFromNow = (seconds: number): number => {
  return Math.trunc(Date.now() / 1_000) + seconds
}

const EXPIRES_AT = getSecondsFromNow(3_600)
const ACCESS_TOKEN_PAYLOAD = {
  iss: ISSUER,
  aud: ["gateway", "account"],
  sub: USER_ID,
  typ: "Bearer",
  azp: "admin-web",
  exp: EXPIRES_AT,
  name: "Inès Durand",
  preferred_username: "ines.durand@cnam.example",
  email: "ines.durand@cnam.example",
  realm_access: { roles: ["MFA_REQUIRED"] },
  associations: { cnamus: ["BUREAU", "STUDENT"], adecaweb: ["STUDENT"], gutenberg: ["BUREAU"] },
}
const ID_TOKEN_PAYLOAD = {
  iss: ISSUER,
  aud: "admin-web",
  sub: USER_ID,
  typ: "ID",
  exp: EXPIRES_AT,
  nonce: NONCE,
}

interface RequestReceived {
  method: string
  path: string
  authorization: string | null
  body: string
}
type Answer = (request: RequestReceived) => Response | Promise<Response>

const OPENID_PATH = "/auth/realms/studrp/protocol/openid-connect"
const ADMINISTRATION_PATH = "/auth/admin/realms/studrp"

let requests: RequestReceived[] = []
let answers: Record<string, Answer> = {}
let server: Bun.Server<undefined>
let client: KeycloakHttpClient

const answerTokens = (tokens: { accessToken: string; idToken: string }): void => {
  answers[`POST ${OPENID_PATH}/token`] = () => {
    return Response.json({
      access_token: tokens.accessToken,
      id_token: tokens.idToken,
      refresh_token: REFRESH_TOKEN,
    })
  }
}
const answerServiceToken = (expiresInSeconds: number): void => {
  answers[`POST ${OPENID_PATH}/token`] = () => {
    return Response.json({ access_token: "service-token-test", expires_in: expiresInSeconds })
  }
}
const countRequests = (path: string): number => {
  return requests.filter((request) => {
    return request.path === path
  }).length
}

const answerNumberedServiceTokens = (): void => {
  answers[`POST ${OPENID_PATH}/token`] = () => {
    const tokensCount = countRequests(`${OPENID_PATH}/token`)
    return Response.json({ access_token: `service-token-${tokensCount}`, expires_in: 3_600 })
  }
}

describe("KeycloakHttpClient", () => {
  beforeEach(() => {
    requests = []
    answers = {
      [`GET ${OPENID_PATH}/certs`]: () => {
        return Response.json(REALM_KEYS)
      },
    }
    server = Bun.serve({
      port: 0,
      fetch: async (request) => {
        const url = new URL(request.url)
        const requestReceived = {
          method: request.method,
          path: url.pathname,
          authorization: request.headers.get("authorization"),
          body: await request.text(),
        }
        requests.push(requestReceived)
        const answer = answers[`${request.method} ${url.pathname}`]
        return answer == null
          ? Response.json({ error: "unknown" }, { status: 404 })
          : await answer(requestReceived)
      },
    })
    client = new KeycloakHttpClient({
      issuer: ISSUER,
      internalURL: `${server.url.origin}/auth`,
      serviceSecret: SERVICE_SECRET,
      webURL: WEB_URL,
    })
  })

  afterEach(async () => {
    await server.stop(true)
  })

  describe("getAuthorizationURL", () => {
    it("should send the browser to the public address, with the hash of the code verifier", () => {
      // Arrange - Given
      const input = { state: "state-test", nonce: NONCE, codeVerifier: EXCHANGE.codeVerifier }

      // Act - When
      const output = new URL(client.getAuthorizationURL(input))

      // Assert - Then
      const expected = {
        address: `${ISSUER}/protocol/openid-connect/auth`,
        parameters: {
          client_id: "admin-web",
          response_type: "code",
          scope: "openid",
          redirect_uri: `${WEB_URL}/server/auth/callback`,
          state: input.state,
          nonce: input.nonce,
          code_challenge: crypto
            .createHash("sha256")
            .update(input.codeVerifier)
            .digest("base64url"),
          code_challenge_method: "S256",
        },
      }
      assert.strictEqual(`${output.origin}${output.pathname}`, expected.address)
      assert.deepStrictEqual(Object.fromEntries(output.searchParams), expected.parameters)
    })
  })

  describe("openSession", () => {
    it("should read who signs in, and the boards they belong to", async () => {
      // Arrange - Given
      answerTokens({
        accessToken: await signToken({ payload: ACCESS_TOKEN_PAYLOAD }),
        idToken: await signToken({ payload: ID_TOKEN_PAYLOAD }),
      })

      // Act - When
      const output = await client.openSession(EXCHANGE)

      // Assert - Then
      const expected = {
        identity: {
          userId: USER_ID,
          displayName: ACCESS_TOKEN_PAYLOAD.name,
          email: ACCESS_TOKEN_PAYLOAD.email,
          isStaff: false,
          boardAssociationSlugs: ["cnamus", "gutenberg"],
        },
        refreshToken: REFRESH_TOKEN,
        expiresAt: new Date(EXPIRES_AT * 1_000),
      }
      assert.deepStrictEqual(output, expected)
    })

    it("should recognize the team, and ignore the unknown roles", async () => {
      // Arrange - Given
      const input = {
        ...ACCESS_TOKEN_PAYLOAD,
        realm_access: { roles: ["UNKNOWN", "STUDRP_ADMIN"] },
        associations: { cnamus: ["UNKNOWN"] },
      }
      answerTokens({
        accessToken: await signToken({ payload: input }),
        idToken: await signToken({ payload: ID_TOKEN_PAYLOAD }),
      })

      // Act - When
      const output = await client.openSession(EXCHANGE)

      // Assert - Then
      const expected = { isStaff: true, boardAssociationSlugs: [] }
      assert.partialDeepStrictEqual(output?.identity, expected)
    })

    it("should open no session when Keycloak refuses the code", async () => {
      // Arrange - Given
      answers[`POST ${OPENID_PATH}/token`] = () => {
        return Response.json({ error: "invalid_grant" }, { status: 400 })
      }

      // Act - When
      const output = await client.openSession(EXCHANGE)

      // Assert - Then
      const expected = null
      assert.strictEqual(output, expected)
    })

    it("should open no session when the ID token answers another sign-in", async () => {
      // Arrange - Given
      const input = { ...ID_TOKEN_PAYLOAD, nonce: "another-nonce" }
      answerTokens({
        accessToken: await signToken({ payload: ACCESS_TOKEN_PAYLOAD }),
        idToken: await signToken({ payload: input }),
      })

      // Act - When
      const output = await client.openSession(EXCHANGE)

      // Assert - Then
      const expected = null
      assert.strictEqual(output, expected)
    })

    const ACCESS_TOKENS_INVALID: Record<string, SignTokenInput> = {
      "names the internal address as its issuer": {
        payload: { ...ACCESS_TOKEN_PAYLOAD, iss: "http://keycloak:8080/auth/realms/studrp" },
      },
      "is meant for another audience": { payload: { ...ACCESS_TOKEN_PAYLOAD, aud: ["account"] } },
      "was issued to another application": {
        payload: { ...ACCESS_TOKEN_PAYLOAD, azp: "stud-web" },
      },
      "is not an access token": { payload: { ...ACCESS_TOKEN_PAYLOAD, typ: "ID" } },
      "is expired": { payload: { ...ACCESS_TOKEN_PAYLOAD, exp: getSecondsFromNow(-60) } },
      "never expires": { payload: { ...ACCESS_TOKEN_PAYLOAD, exp: undefined } },
      "is signed with an unknown key": { payload: ACCESS_TOKEN_PAYLOAD, key: stranger.privateKey },
      "is signed with another algorithm": {
        payload: ACCESS_TOKEN_PAYLOAD,
        algorithm: "HS256",
        key: new TextEncoder().encode(JSON.stringify(REALM_KEYS)),
      },
    }
    it.each(Object.entries(ACCESS_TOKENS_INVALID))(
      "should reject an access token that %s",
      async (_reason, input) => {
        // Arrange - Given
        answerTokens({
          accessToken: await signToken(input),
          idToken: await signToken({ payload: ID_TOKEN_PAYLOAD }),
        })

        // Act - When
        const output = client.openSession(EXCHANGE)

        // Assert - Then
        const expected = Error
        await assert.rejects(output, expected)
      },
    )
  })

  describe("refreshSession", () => {
    it("should return no session when Keycloak refuses the refresh token", async () => {
      // Arrange - Given
      answers[`POST ${OPENID_PATH}/token`] = () => {
        return Response.json({ error: "invalid_grant" }, { status: 400 })
      }

      // Act - When
      const output = await client.refreshSession(REFRESH_TOKEN)

      // Assert - Then
      const expected = null
      assert.strictEqual(output, expected)
    })

    it("should fail without naming the refresh token when Keycloak is broken", async () => {
      // Arrange - Given
      answers[`POST ${OPENID_PATH}/token`] = () => {
        return Response.json({ error: "unavailable" }, { status: 503 })
      }

      // Act - When
      const output = client.refreshSession(REFRESH_TOKEN)

      // Assert - Then
      await assert.rejects(output, (error) => {
        const details = Bun.inspect(error)
        assert.match(details, /503/u)
        assert.doesNotMatch(details, new RegExp(REFRESH_TOKEN, "u"))
        return true
      })
    })
  })

  describe("the service account", () => {
    it("should reuse its token until it is about to expire", async () => {
      // Arrange - Given
      answerServiceToken(3_600)
      answers[`GET ${ADMINISTRATION_PATH}/users`] = () => {
        return Response.json([])
      }

      // Act - When
      await client.getAccountByEmail("ines.durand@cnam.example")
      await client.getAccountByEmail("lea.martin@cnam.example")

      // Assert - Then
      const expected = { tokensCount: 1, authorization: "Bearer service-token-test" }
      assert.strictEqual(countRequests(`${OPENID_PATH}/token`), expected.tokensCount)
      assert.strictEqual(requests.at(-1)?.authorization, expected.authorization)
    })

    it("should ask for a new token when the previous one is about to expire", async () => {
      // Arrange - Given
      answerServiceToken(10)
      answers[`GET ${ADMINISTRATION_PATH}/users`] = () => {
        return Response.json([])
      }

      // Act - When
      await client.getAccountByEmail("ines.durand@cnam.example")
      await client.getAccountByEmail("lea.martin@cnam.example")

      // Assert - Then
      const expected = 2
      assert.strictEqual(countRequests(`${OPENID_PATH}/token`), expected)
    })
  })

  describe("a service token that Keycloak no longer accepts", () => {
    it("should be replaced within the same request", async () => {
      // Arrange - Given
      answerNumberedServiceTokens()
      const accountCreated = { username: "ines.durand@cnam.example" }
      answers[`POST ${ADMINISTRATION_PATH}/users`] = ({ authorization }) => {
        const status = authorization === "Bearer service-token-1" ? 401 : 201
        return new Response(null, { status })
      }
      answers[`GET ${ADMINISTRATION_PATH}/users`] = () => {
        return Response.json([
          {
            id: USER_ID,
            ...accountCreated,
            email: accountCreated.username,
            enabled: true,
            emailVerified: false,
            access: { manage: true },
          },
        ])
      }

      // Act - When
      const output = await client.createAccount({
        email: accountCreated.username,
        firstName: "Inès",
        lastName: "Durand",
      })

      // Assert - Then
      const expected = USER_ID
      assert.strictEqual(output.id, expected)
      const bodies = requests
        .filter((request) => {
          return request.method === "POST" && request.path === `${ADMINISTRATION_PATH}/users`
        })
        .map((request) => {
          return (JSON.parse(request.body) as { email: string }).email
        })
      const expectedBodies = [accountCreated.username, accountCreated.username]
      assert.deepStrictEqual(bodies, expectedBodies)
    })

    it("should be replaced once, then fail", async () => {
      // Arrange - Given
      answerNumberedServiceTokens()
      answers[`GET ${ADMINISTRATION_PATH}/users`] = () => {
        return Response.json({ error: "HTTP 401 Unauthorized" }, { status: 401 })
      }

      // Act - When
      const output = client.getAccountByEmail("ines.durand@cnam.example")

      // Assert - Then
      await assert.rejects(output, /401/u)
      const expected = 2
      assert.strictEqual(countRequests(`${ADMINISTRATION_PATH}/users`), expected)
    })

    it("should be replaced only when it is still the current one", async () => {
      // Arrange - Given
      answerNumberedServiceTokens()
      const serviceToken = await client.getServiceToken()
      client.discardServiceToken(serviceToken)
      await client.getServiceToken()

      // Act - When
      client.discardServiceToken(serviceToken)

      // Assert - Then
      const output = await client.getServiceToken()
      const expected = "service-token-2"
      assert.strictEqual(output, expected)
    })
  })

  describe("getBoardMembers", () => {
    const GROUP_ID = "00000000-0000-4000-8000-000000000001"
    const GROUP_PATH = `${ADMINISTRATION_PATH}/group-by-path/associations/cnamus/bureau`

    it("should read who belongs to the board, and whether they may sign in", async () => {
      // Arrange - Given
      answerServiceToken(3_600)
      answers[`GET ${GROUP_PATH}`] = () => {
        return Response.json({ id: GROUP_ID })
      }
      const email = "ines.durand@cnam.example"
      answers[`GET ${ADMINISTRATION_PATH}/groups/${GROUP_ID}/members`] = () => {
        return Response.json([
          {
            id: USER_ID,
            username: email,
            email,
            firstName: "Inès",
            lastName: "Durand",
            enabled: true,
          },
          { id: GROUP_ID, username: "bob@cnam.example", email: "bob@cnam.example", enabled: false },
        ])
      }

      // Act - When
      const output = await client.getBoardMembers("cnamus")

      // Assert - Then
      const expected = [
        { id: USER_ID, displayName: "Inès Durand", email, isEnabled: true },
        {
          id: GROUP_ID,
          displayName: "bob@cnam.example",
          email: "bob@cnam.example",
          isEnabled: false,
        },
      ]
      assert.deepStrictEqual(output, expected)
    })

    it("should return nobody when the association has no groups yet", async () => {
      // Arrange - Given
      answerServiceToken(3_600)
      answers[`GET ${GROUP_PATH}`] = () => {
        return Response.json({ error: "Group path does not exist" }, { status: 404 })
      }

      // Act - When
      const output = await client.getBoardMembers("cnamus")

      // Assert - Then
      const expected: typeof output = []
      assert.deepStrictEqual(output, expected)
    })
  })

  describe("createAssociationGroups", () => {
    const GROUP_PATHS = [
      "associations",
      "associations/cnamus",
      "associations/cnamus/bureau",
      "associations/cnamus/student",
    ]
    const getGroupId = (path: string): string => {
      return `00000000-0000-4000-8000-${GROUP_PATHS.indexOf(path).toString().padStart(12, "0")}`
    }
    const answerGroups = (): Set<string> => {
      const pathsCreated = new Set(["associations"])
      for (const path of GROUP_PATHS) {
        answers[`GET ${ADMINISTRATION_PATH}/group-by-path/${path}`] = () => {
          if (!pathsCreated.has(path)) {
            return Response.json({ error: "Group path does not exist" }, { status: 404 })
          }
          return path.endsWith("/student")
            ? Response.json({ error: "HTTP 403 Forbidden" }, { status: 403 })
            : Response.json({ id: getGroupId(path) })
        }
        answers[`POST ${ADMINISTRATION_PATH}/groups/${getGroupId(path)}/children`] = (request) => {
          const { name } = JSON.parse(request.body) as { name: string }
          const childPath = `${path}/${name}`
          if (pathsCreated.has(childPath)) {
            return Response.json({ errorMessage: "Sibling group already exists." }, { status: 409 })
          }
          pathsCreated.add(childPath)
          return Response.json({ id: getGroupId(childPath) }, { status: 201 })
        }
      }
      return pathsCreated
    }
    const BOARD_ROLES_PATH = `${ADMINISTRATION_PATH}/groups/${getGroupId("associations/cnamus/bureau")}/role-mappings/realm`

    beforeEach(() => {
      answerServiceToken(3_600)
      answers[`POST ${BOARD_ROLES_PATH}`] = () => {
        return new Response(null, { status: 204 })
      }
    })

    it("should create the groups, and require two factors from the board", async () => {
      // Arrange - Given
      const input = "cnamus"
      const output = answerGroups()

      // Act - When
      await client.createAssociationGroups(input)

      // Assert - Then
      const expected = { paths: GROUP_PATHS, boardRolesCount: 1 }
      assert.deepStrictEqual([...output], expected.paths)
      assert.strictEqual(countRequests(BOARD_ROLES_PATH), expected.boardRolesCount)
    })

    it("should succeed again when the groups already exist", async () => {
      // Arrange - Given
      const input = "cnamus"
      const output = answerGroups()
      await client.createAssociationGroups(input)

      // Act - When
      await client.createAssociationGroups(input)

      // Assert - Then
      const expected = GROUP_PATHS
      assert.deepStrictEqual([...output], expected)
    })

    it("should use the group another request creates at the same time", async () => {
      // Arrange - Given
      const input = "cnamus"
      const pathsCreated = answerGroups()
      const rootChildrenPath = `POST ${ADMINISTRATION_PATH}/groups/${getGroupId("associations")}/children`
      answers[rootChildrenPath] = () => {
        pathsCreated.add("associations/cnamus")
        return Response.json({ errorMessage: "Sibling group already exists." }, { status: 409 })
      }

      // Act - When
      await client.createAssociationGroups(input)

      // Assert - Then
      const expected = GROUP_PATHS
      assert.deepStrictEqual([...pathsCreated], expected)
    })
  })
})

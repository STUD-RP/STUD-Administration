import { call, ORPCError } from "@orpc/server"
import type {
  Association,
  AssociationAddress,
  AssociationBankAccount,
  AssociationEditable,
  AssociationSummary,
} from "@repo/models/Association"
import { getAssociationSlugSuggestion } from "@repo/models/Association"
import { PAGINATION_PER_PAGE_DEFAULT } from "@repo/models/Entity"
import type { CountryISO } from "@repo/models/I18n"
import { ASSOCIATION_ADECAWEB_MOCK, ASSOCIATION_CNAMUS_MOCK } from "@repo/models/mock/Association"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import {
  ASSOCIATION_EDITABLE_TEST,
  ASSOCIATION_SUBSCRIPTION_TEST,
  createAssociationTest,
  createAuthTest,
  createAuthWithoutAssociationTest,
  getTestContext,
} from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

const CNAMUS_SETTINGS = {
  siret: ASSOCIATION_CNAMUS_MOCK.siret,
  address: ASSOCIATION_CNAMUS_MOCK.address,
  membershipFee: ASSOCIATION_CNAMUS_MOCK.membershipFee,
} as const satisfies Partial<AssociationEditable>
const ADECAWEB_SETTINGS = {
  siret: ASSOCIATION_ADECAWEB_MOCK.siret,
  address: ASSOCIATION_ADECAWEB_MOCK.address,
  primaryColor: ASSOCIATION_ADECAWEB_MOCK.primaryColor,
} as const satisfies Partial<AssociationEditable>

const BANK_ACCOUNT_STRASBOURG = {
  holderName: "BDE Horizon",
  iban: "FR8220041010101002296296331",
  bic: "PSSTFRPPSTR",
} as const satisfies AssociationBankAccount

const getAddress = (city: string, countryISO: CountryISO = "FR"): AssociationAddress => {
  return { street: "1 place Kléber", zipCode: "67000", city, countryISO }
}

const getSearchItem = (
  association: AssociationSummary,
  settings: Partial<AssociationEditable> = {},
): Association => {
  return {
    ...ASSOCIATION_EDITABLE_TEST,
    ...ASSOCIATION_SUBSCRIPTION_TEST,
    ...settings,
    ...association,
    slug: getAssociationSlugSuggestion(association.name),
  }
}

const searchAssociationNames = async (
  input: ApiInputs["association"]["search"],
): Promise<string[]> => {
  const context = getTestContext(input.headers)
  const { items } = await call(apiRouter.association.search, input, { context })
  return items.map((item) => {
    return item.name
  })
}

describe("association.search", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const input: ApiInputs["association"]["search"] = { headers: {}, query: {} }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.search, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  describe("as a super administrator", () => {
    it("should list every association with its settings, sorted by name by default", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS", CNAMUS_SETTINGS)
      const adecaweb = await createAssociationTest("ADECAWEB", ADECAWEB_SETTINGS)
      const bde = await createAssociationTest("BDE")
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["association"]["search"] = {
        headers: { authorization: alice.authorization },
        query: {},
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = await call(apiRouter.association.search, input, { context })

      // Assert - Then
      const expected = {
        items: [
          getSearchItem(adecaweb, ADECAWEB_SETTINGS),
          getSearchItem(bde),
          getSearchItem(cnamus, CNAMUS_SETTINGS),
        ],
        totalItems: 3,
        perPage: PAGINATION_PER_PAGE_DEFAULT,
      }
      assert.deepEqual(output, expected)
    })

    it("should return the requested page, with the total count of every page", async () => {
      // Arrange - Given
      await createAssociationTest("Alpha")
      await createAssociationTest("Beta")
      const gamma = await createAssociationTest("Gamma")
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["association"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { page: 2, perPage: 2 },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = await call(apiRouter.association.search, input, { context })

      // Assert - Then
      const expected = { items: [getSearchItem(gamma)], totalItems: 3, perPage: 2 }
      assert.deepEqual(output, expected)
    })

    describe("query", () => {
      it("should match the name, ignoring case", async () => {
        // Arrange - Given
        await createAssociationTest("CNAMUS")
        await createAssociationTest("ADECAWEB")
        const alice = await createAuthTest({ role: "superAdministrator" })
        const input: ApiInputs["association"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { query: "cnam" },
        }

        // Act - When
        const output = await searchAssociationNames(input)

        // Assert - Then
        const expected = ["CNAMUS"]
        assert.deepEqual(output, expected)
      })

      it("should match the slug", async () => {
        // Arrange - Given
        await createAssociationTest("BDA Kléber")
        await createAssociationTest("BDE Horizon")
        const alice = await createAuthTest({ role: "superAdministrator" })
        const input: ApiInputs["association"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { query: "bda-kleber" },
        }

        // Act - When
        const output = await searchAssociationNames(input)

        // Assert - Then
        const expected = ["BDA Kléber"]
        assert.deepEqual(output, expected)
      })

      it("should match the SIRET typed with spaces", async () => {
        // Arrange - Given
        await createAssociationTest("CNAMUS", { siret: "81234567100000" })
        await createAssociationTest("ADECAWEB", { siret: "42198765100005" })
        const alice = await createAuthTest({ role: "superAdministrator" })
        const input: ApiInputs["association"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { query: "812 345 671" },
        }

        // Act - When
        const output = await searchAssociationNames(input)

        // Assert - Then
        const expected = ["CNAMUS"]
        assert.deepEqual(output, expected)
      })

      it("should match the city, ignoring case and accents", async () => {
        // Arrange - Given
        await createAssociationTest("CNAMUS", { address: getAddress("Sélestat") })
        await createAssociationTest("ADECAWEB", { address: getAddress("Strasbourg") })
        const alice = await createAuthTest({ role: "superAdministrator" })
        const input: ApiInputs["association"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { query: "SELESTAT" },
        }

        // Act - When
        const output = await searchAssociationNames(input)

        // Assert - Then
        const expected = ["CNAMUS"]
        assert.deepEqual(output, expected)
      })
    })

    describe("sort", () => {
      it("should sort by SIRET, the associations without one last", async () => {
        // Arrange - Given
        await createAssociationTest("Alpha", { siret: "81234567100000" })
        await createAssociationTest("Beta")
        await createAssociationTest("Gamma", { siret: "42198765100005" })
        const alice = await createAuthTest({ role: "superAdministrator" })
        const input: ApiInputs["association"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { sortBy: "siret" },
        }

        // Act - When
        const output = await searchAssociationNames(input)

        // Assert - Then
        const expected = ["Gamma", "Alpha", "Beta"]
        assert.deepEqual(output, expected)
      })

      it("should sort by SIRET in descending order, the associations without one still last", async () => {
        // Arrange - Given
        await createAssociationTest("Alpha", { siret: "81234567100000" })
        await createAssociationTest("Beta")
        await createAssociationTest("Gamma", { siret: "42198765100005" })
        const alice = await createAuthTest({ role: "superAdministrator" })
        const input: ApiInputs["association"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { sortBy: "siret", sortDirection: "desc" },
        }

        // Act - When
        const output = await searchAssociationNames(input)

        // Assert - Then
        const expected = ["Alpha", "Gamma", "Beta"]
        assert.deepEqual(output, expected)
      })

      it("should sort by city, the associations without an address last", async () => {
        // Arrange - Given
        await createAssociationTest("Alpha", { address: getAddress("Strasbourg") })
        await createAssociationTest("Beta")
        await createAssociationTest("Gamma", { address: getAddress("Kehl", "DE") })
        const alice = await createAuthTest({ role: "superAdministrator" })
        const input: ApiInputs["association"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { sortBy: "addressCity" },
        }

        // Act - When
        const output = await searchAssociationNames(input)

        // Assert - Then
        const expected = ["Gamma", "Alpha", "Beta"]
        assert.deepEqual(output, expected)
      })

      it("should sort by country in descending order, the associations without an address last", async () => {
        // Arrange - Given
        await createAssociationTest("Alpha", { address: getAddress("Kehl", "DE") })
        await createAssociationTest("Beta")
        await createAssociationTest("Gamma", { address: getAddress("Strasbourg") })
        const alice = await createAuthTest({ role: "superAdministrator" })
        const input: ApiInputs["association"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { sortBy: "addressCountryISO", sortDirection: "desc" },
        }

        // Act - When
        const output = await searchAssociationNames(input)

        // Assert - Then
        const expected = ["Gamma", "Alpha", "Beta"]
        assert.deepEqual(output, expected)
      })

      it("should order by the group first, then by the sort within each group", async () => {
        // Arrange - Given
        await createAssociationTest("Zeta", { address: getAddress("Strasbourg") })
        await createAssociationTest("Alpha", { address: getAddress("Kehl", "DE") })
        await createAssociationTest("Gamma")
        await createAssociationTest("Beta", { address: getAddress("Strasbourg") })
        const alice = await createAuthTest({ role: "superAdministrator" })
        const input: ApiInputs["association"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { sortBy: "name", groupBy: "addressCountryISO" },
        }

        // Act - When
        const output = await searchAssociationNames(input)

        // Assert - Then
        const expected = ["Alpha", "Beta", "Zeta", "Gamma"]
        assert.deepEqual(output, expected)
      })
    })

    describe("filters", () => {
      it("should only list the associations located in the chosen countries", async () => {
        // Arrange - Given
        await createAssociationTest("Alpha", { address: getAddress("Kehl", "DE") })
        await createAssociationTest("Beta", { address: getAddress("Strasbourg") })
        await createAssociationTest("Gamma")
        const alice = await createAuthTest({ role: "superAdministrator" })
        const input: ApiInputs["association"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { addressCountryISO: ["DE"] },
        }
        const context = getTestContext(input.headers)

        // Act - When
        const { items, totalItems } = await call(apiRouter.association.search, input, {
          context,
        })
        const output = {
          names: items.map((item) => {
            return item.name
          }),
          totalItems,
        }

        // Assert - Then
        const expected = { names: ["Alpha"], totalItems: 1 }
        assert.deepEqual(output, expected)
      })

      it("should only list the suspended associations", async () => {
        // Arrange - Given
        await createAssociationTest("Alpha", { status: "suspended" })
        await createAssociationTest("Beta")
        const alice = await createAuthTest({ role: "superAdministrator" })
        const input: ApiInputs["association"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { status: ["suspended"] },
        }

        // Act - When
        const output = await searchAssociationNames(input)

        // Assert - Then
        const expected = ["Alpha"]
        assert.deepEqual(output, expected)
      })

      it("should only list the associations with a bank account", async () => {
        // Arrange - Given
        await createAssociationTest("Alpha", { bankAccount: BANK_ACCOUNT_STRASBOURG })
        await createAssociationTest("Beta")
        const alice = await createAuthTest({ role: "superAdministrator" })
        const input: ApiInputs["association"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { hasBankAccount: [true] },
        }

        // Act - When
        const output = await searchAssociationNames(input)

        // Assert - Then
        const expected = ["Alpha"]
        assert.deepEqual(output, expected)
      })

      it("should only list the associations without a bank account", async () => {
        // Arrange - Given
        await createAssociationTest("Alpha", { bankAccount: BANK_ACCOUNT_STRASBOURG })
        await createAssociationTest("Beta")
        const alice = await createAuthTest({ role: "superAdministrator" })
        const input: ApiInputs["association"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { hasBankAccount: [false] },
        }

        // Act - When
        const output = await searchAssociationNames(input)

        // Assert - Then
        const expected = ["Beta"]
        assert.deepEqual(output, expected)
      })

      it("should list every association when both with and without a bank account are chosen", async () => {
        // Arrange - Given
        await createAssociationTest("Alpha", { bankAccount: BANK_ACCOUNT_STRASBOURG })
        await createAssociationTest("Beta")
        const alice = await createAuthTest({ role: "superAdministrator" })
        const input: ApiInputs["association"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { hasBankAccount: [true, false] },
        }

        // Act - When
        const output = await searchAssociationNames(input)

        // Assert - Then
        const expected = ["Alpha", "Beta"]
        assert.deepEqual(output, expected)
      })
    })
  })

  describe("as an association administrator", () => {
    it("should only list their own associations", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      await createAssociationTest("ADECAWEB")
      const bde = await createAssociationTest("BDE")
      const alice = await createAuthTest({ associationIds: [cnamus.id, bde.id] })
      await createAuthTest({ associationIds: [cnamus.id] })
      const input: ApiInputs["association"]["search"] = {
        headers: { authorization: alice.authorization },
        query: {},
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = await call(apiRouter.association.search, input, { context })

      // Assert - Then
      const expected = {
        items: [getSearchItem(bde), getSearchItem(cnamus)],
        totalItems: 2,
        perPage: PAGINATION_PER_PAGE_DEFAULT,
      }
      assert.deepEqual(output, expected)
    })

    it("should not tell which of their associations have a bank account", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS", { bankAccount: BANK_ACCOUNT_STRASBOURG })
      const adecaweb = await createAssociationTest("ADECAWEB")
      const alice = await createAuthTest({ associationIds: [cnamus.id, adecaweb.id] })
      const headers = { authorization: alice.authorization }

      // Act - When
      const output = await Promise.all(
        [[true], [false]].map(async (hasBankAccount) => {
          return await searchAssociationNames({ headers, query: { hasBankAccount } })
        }),
      )

      // Assert - Then
      const expected = [
        ["ADECAWEB", "CNAMUS"],
        ["ADECAWEB", "CNAMUS"],
      ]
      assert.deepEqual(output, expected)
    })

    it("should list no association when they hold none", async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      const alice = await createAuthWithoutAssociationTest()
      const input: ApiInputs["association"]["search"] = {
        headers: { authorization: alice.authorization },
        query: {},
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = await call(apiRouter.association.search, input, { context })

      // Assert - Then
      const expected = { items: [], totalItems: 0, perPage: PAGINATION_PER_PAGE_DEFAULT }
      assert.deepEqual(output, expected)
    })

    it("should never list an association of another administrator, even when it matches the filters", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS", CNAMUS_SETTINGS)
      const adecaweb = await createAssociationTest("ADECAWEB", ADECAWEB_SETTINGS)
      const alice = await createAuthTest({ associationIds: [cnamus.id] })
      await createAuthTest({ associationIds: [adecaweb.id] })
      const input: ApiInputs["association"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { addressCountryISO: ["FR"], hasBankAccount: [true, false] },
      }

      // Act - When
      const output = await searchAssociationNames(input)

      // Assert - Then
      const expected = ["CNAMUS"]
      assert.deepEqual(output, expected)
    })

    it("should never list an association of another administrator, even when its name is searched", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const adecaweb = await createAssociationTest("ADECAWEB")
      const alice = await createAuthTest({ associationIds: [cnamus.id] })
      await createAuthTest({ associationIds: [adecaweb.id] })
      const input: ApiInputs["association"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { query: "ADECAWEB" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = await call(apiRouter.association.search, input, { context })

      // Assert - Then
      const expected = { items: [], totalItems: 0, perPage: PAGINATION_PER_PAGE_DEFAULT }
      assert.deepEqual(output, expected)
    })
  })
})

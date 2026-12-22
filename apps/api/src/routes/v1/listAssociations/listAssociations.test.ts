import { PAGINATION_V1_PAGE_SIZE_DEFAULT } from "@repo/models/AssociationV1"
import { PAGINATION_PER_PAGE_MAX } from "@repo/models/Entity"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { createAssociationTest } from "../../../_test/utils.ts"
import {
  CALLER_STUDRP_ADMIN,
  getAssociationCaller,
  getServiceCaller,
  requestV1Test,
} from "../_test/utils.ts"

const getPage = (body: unknown): { slugs: string[]; pagination: unknown } => {
  const { data, pagination } = body as { data: Array<{ slug: string }>; pagination: unknown }
  return {
    slugs: data.map((association) => {
      return association.slug
    }),
    pagination,
  }
}

describe("listAssociations", () => {
  for (const [description, caller] of [
    ["a board member", getAssociationCaller("cnamus", "BUREAU")],
    ["a service", getServiceCaller("back")],
  ] as const) {
    it(`should answer 403 to ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")

      // Act - When
      const { status: output } = await requestV1Test({
        method: "GET",
        path: "/v1/associations",
        caller,
      })

      // Assert - Then
      const expected = 403
      assert.strictEqual(output, expected)
    })
  }

  it("should list the first page of every association, sorted by slug", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    await createAssociationTest("ADECAWEB")

    // Act - When
    const { body } = await requestV1Test({
      method: "GET",
      path: "/v1/associations",
      caller: CALLER_STUDRP_ADMIN,
    })

    // Assert - Then
    const output = getPage(body)
    const expected = {
      slugs: ["adecaweb", "cnamus"],
      pagination: {
        page: 1,
        pageSize: PAGINATION_V1_PAGE_SIZE_DEFAULT,
        totalItems: 2,
        totalPages: 1,
      },
    }
    assert.deepEqual(output, expected)
  })

  it("should list the chosen page", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    await createAssociationTest("ADECAWEB")
    await createAssociationTest("BDE")

    // Act - When
    const { body } = await requestV1Test({
      method: "GET",
      path: "/v1/associations?page=2&pageSize=2",
      caller: CALLER_STUDRP_ADMIN,
    })

    // Assert - Then
    const output = getPage(body)
    const expected = {
      slugs: ["cnamus"],
      pagination: { page: 2, pageSize: 2, totalItems: 3, totalPages: 2 },
    }
    assert.deepEqual(output, expected)
  })

  for (const [parameter, value] of [
    ["page", "0"],
    ["page", "first"],
    ["pageSize", "0"],
    ["pageSize", `${PAGINATION_PER_PAGE_MAX + 1}`],
  ] as const) {
    it(`should answer 400 and name the parameter when "${parameter}" is "${value}"`, async () => {
      // Arrange - Given
      const path = `/v1/associations?${parameter}=${value}`

      // Act - When
      const { status, body } = await requestV1Test({
        method: "GET",
        path,
        caller: CALLER_STUDRP_ADMIN,
      })

      // Assert - Then
      const { errors } = body as { errors: Array<{ field: string }> }
      const output = { status, field: errors[0]?.field }
      const expected = { status: 400, field: parameter }
      assert.deepEqual(output, expected)
    })
  }
})

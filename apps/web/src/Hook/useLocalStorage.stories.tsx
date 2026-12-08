import { expect } from "storybook/test"
import * as z from "zod"
import { preview } from "../../.storybook/preview.tsx"
import { Button } from "../Design/Button/Button.tsx"
import { useLocalStorage } from "./useLocalStorage.ts"

const KEY = "test.useLocalStorage"

const PreferencesZodObject = z.object({
  columnOrder: z.array(z.string()),
  groupBy: z.string().nullable(),
})
type Preferences = z.infer<typeof PreferencesZodObject>

const INITIAL_VALUE: Preferences = { columnOrder: ["lastName"], groupBy: null }

const setPersistedEntry = (input: { version: number; data: unknown }): void => {
  window.localStorage.setItem(KEY, JSON.stringify(input))
}

const getPersistedData = (): unknown => {
  const serializedEntry = window.localStorage.getItem(KEY)
  if (serializedEntry == null) {
    return null
  }
  return (JSON.parse(serializedEntry) as { data: unknown }).data
}

const dropUnknownColumns = (
  persistedValue: Preferences,
  initialValue: Preferences,
): Preferences => {
  const knownColumnIds = new Set(initialValue.columnOrder)
  return {
    columnOrder: persistedValue.columnOrder.filter((columnId) => {
      return knownColumnIds.has(columnId)
    }),
    groupBy:
      persistedValue.groupBy != null && knownColumnIds.has(persistedValue.groupBy)
        ? persistedValue.groupBy
        : null,
  }
}

interface PreferencesExampleProps {
  label: string
  storageKey?: string | null
  version?: number
  isMigrated?: boolean
}
const PreferencesExample: React.FC<PreferencesExampleProps> = (props) => {
  const { label, storageKey = KEY, version, isMigrated = false } = props

  const { value, setValue, clear } = useLocalStorage({
    key: storageKey,
    initialValue: INITIAL_VALUE,
    schemaZod: PreferencesZodObject,
    version,
    migrate: isMigrated ? dropUnknownColumns : undefined,
  })

  return (
    <section aria-label={label} className="flex flex-col items-start gap-2">
      <output aria-label="Valeur">{JSON.stringify(value)}</output>
      <Button
        onClick={() => {
          setValue({ columnOrder: ["email"], groupBy: "email" })
        }}
      >
        Regrouper par email
      </Button>
      <Button
        onClick={() => {
          setValue((previousValue) => {
            return { ...previousValue, groupBy: "lastName" }
          })
        }}
      >
        Regrouper par nom
      </Button>
      <Button
        onClick={() => {
          setValue({ ...INITIAL_VALUE })
        }}
      >
        Revenir aux valeurs initiales
      </Button>
      <Button onClick={clear}>Effacer</Button>
    </section>
  )
}

const meta = preview.meta({
  title: "Hook/useLocalStorage",
  beforeEach: () => {
    window.localStorage.removeItem(KEY)
    return () => {
      window.localStorage.removeItem(KEY)
    }
  },
})
export default meta

export const NothingPersisted = meta.story({
  render: () => {
    return <PreferencesExample label="Préférences" />
  },
})
NothingPersisted.test("should return the initial value", async ({ canvas }) => {
  // Act - When
  const output = await canvas.findByRole("status", { name: "Valeur" })

  // Assert - Then
  const expected = JSON.stringify(INITIAL_VALUE)
  await expect(output).toHaveTextContent(expected)
})
NothingPersisted.test("should persist a value that is set", async ({ canvas, userEvent }) => {
  // Arrange - Given
  const button = await canvas.findByRole("button", { name: "Regrouper par email" })

  // Act - When
  await userEvent.click(button)

  // Assert - Then
  const expected = { columnOrder: ["email"], groupBy: "email" }
  await expect(await canvas.findByRole("status", { name: "Valeur" })).toHaveTextContent(
    JSON.stringify(expected),
  )
  await expect(getPersistedData()).toEqual(expected)
})
NothingPersisted.test(
  "should remove the entry when the value returns to the initial value",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("button", { name: "Regrouper par email" }))

    // Act - When
    await userEvent.click(
      await canvas.findByRole("button", { name: "Revenir aux valeurs initiales" }),
    )

    // Assert - Then
    const expected = null
    await expect(window.localStorage.getItem(KEY)).toBe(expected)
    await expect(await canvas.findByRole("status", { name: "Valeur" })).toHaveTextContent(
      JSON.stringify(INITIAL_VALUE),
    )
  },
)
NothingPersisted.test(
  "should clear the persisted value and reset to the initial value",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("button", { name: "Regrouper par email" }))

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: "Effacer" }))

    // Assert - Then
    const expected = null
    await expect(window.localStorage.getItem(KEY)).toBe(expected)
    await expect(await canvas.findByRole("status", { name: "Valeur" })).toHaveTextContent(
      JSON.stringify(INITIAL_VALUE),
    )
  },
)

export const Persisted = meta.story({
  beforeEach: () => {
    setPersistedEntry({ version: 1, data: { columnOrder: ["firstName"], groupBy: "firstName" } })
  },
  render: () => {
    return <PreferencesExample label="Préférences" />
  },
})
Persisted.test("should return the persisted value", async ({ canvas }) => {
  // Act - When
  const output = await canvas.findByRole("status", { name: "Valeur" })

  // Assert - Then
  const expected = JSON.stringify({ columnOrder: ["firstName"], groupBy: "firstName" })
  await expect(output).toHaveTextContent(expected)
})

export const PersistedByAnOlderVersion = meta.story({
  beforeEach: () => {
    setPersistedEntry({ version: 1, data: { columnOrder: ["outdated"], groupBy: "outdated" } })
  },
  render: () => {
    return <PreferencesExample label="Préférences" version={2} />
  },
})
PersistedByAnOlderVersion.test(
  "should discard a value persisted by an older version",
  async ({ canvas }) => {
    // Act - When
    const output = await canvas.findByRole("status", { name: "Valeur" })

    // Assert - Then
    const expected = JSON.stringify(INITIAL_VALUE)
    await expect(output).toHaveTextContent(expected)
  },
)

export const PersistedBeforeTheColumnsChanged = meta.story({
  beforeEach: () => {
    setPersistedEntry({ version: 1, data: { columnOrder: ["lastName", "city"], groupBy: "city" } })
  },
  render: () => {
    return <PreferencesExample label="Préférences" isMigrated />
  },
})
PersistedBeforeTheColumnsChanged.test(
  "should migrate the persisted value when it is read",
  async ({ canvas }) => {
    // Act - When
    const output = await canvas.findByRole("status", { name: "Valeur" })

    // Assert - Then
    const expected = JSON.stringify({ columnOrder: ["lastName"], groupBy: null })
    await expect(output).toHaveTextContent(expected)
  },
)
PersistedBeforeTheColumnsChanged.test(
  "should hand the migrated value to an update computed from the previous value, so a dropped column never comes back",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const button = await canvas.findByRole("button", { name: "Regrouper par nom" })

    // Act - When
    await userEvent.click(button)

    // Assert - Then
    const expected = { columnOrder: ["lastName"], groupBy: "lastName" }
    await expect(getPersistedData()).toEqual(expected)
  },
)

export const PersistedCorrupted = meta.story({
  beforeEach: () => {
    window.localStorage.setItem(KEY, "not-json")
  },
  render: () => {
    return <PreferencesExample label="Préférences" />
  },
})
PersistedCorrupted.test(
  "should fall back to the initial value when the persisted value is corrupted",
  async ({ canvas }) => {
    // Act - When
    const output = await canvas.findByRole("status", { name: "Valeur" })

    // Assert - Then
    const expected = JSON.stringify(INITIAL_VALUE)
    await expect(output).toHaveTextContent(expected)
  },
)

export const PersistedWithAnotherShape = meta.story({
  beforeEach: () => {
    setPersistedEntry({ version: 1, data: { columnOrder: "lastName", groupBy: null } })
  },
  render: () => {
    return <PreferencesExample label="Préférences" isMigrated />
  },
})
PersistedWithAnotherShape.test(
  "should fall back to the initial value when the persisted value does not match the schema",
  async ({ canvas }) => {
    // Act - When
    const output = await canvas.findByRole("status", { name: "Valeur" })

    // Assert - Then
    const expected = JSON.stringify(INITIAL_VALUE)
    await expect(output).toHaveTextContent(expected)
  },
)

export const WithoutKey = meta.story({
  render: () => {
    return <PreferencesExample label="Préférences" storageKey={null} />
  },
})
WithoutKey.test(
  "should keep the value in memory without touching the storage",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const button = await canvas.findByRole("button", { name: "Regrouper par email" })

    // Act - When
    await userEvent.click(button)

    // Assert - Then
    const expected = { columnOrder: ["email"], groupBy: "email" }
    await expect(await canvas.findByRole("status", { name: "Valeur" })).toHaveTextContent(
      JSON.stringify(expected),
    )
    await expect(window.localStorage.getItem(KEY)).toBeNull()
  },
)

export const TwoHooksSharingAKey = meta.story({
  render: () => {
    return (
      <div className="flex gap-8">
        <PreferencesExample label="Premier tableau" />
        <PreferencesExample label="Second tableau" />
      </div>
    )
  },
})
TwoHooksSharingAKey.test(
  "should show in the second hook the value set by the first one",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const [firstButton] = await canvas.findAllByRole("button", { name: "Regrouper par email" })

    // Act - When
    await userEvent.click(firstButton as HTMLElement)

    // Assert - Then
    const expected = JSON.stringify({ columnOrder: ["email"], groupBy: "email" })
    const [, secondOutput] = await canvas.findAllByRole("status", { name: "Valeur" })
    await expect(secondOutput).toHaveTextContent(expected)
  },
)

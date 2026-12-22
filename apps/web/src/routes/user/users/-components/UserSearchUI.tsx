import type {
  UserGroupableField,
  UserInfo,
  UserRole,
  UserSearchItem,
  UserSearchQuery,
  UserSortableField,
  UserUpdateRole,
} from "@repo/models/AuthUser"
import { USER_GROUPABLE_FIELDS, USER_ROLES, USER_SORTABLE_FIELDS } from "@repo/models/AuthUser"
import type { PaginationInformation, SortDirection } from "@repo/models/Entity"
import { getCanonicalSet } from "@repo/models/Entity"
import { getTimezoneLabel, I18N_LOCALE_LABELS } from "@repo/models/I18n"
import { Link } from "@tanstack/react-router"
import { Plus } from "lucide-react"
import { useMemo, useState } from "react"
import { useTranslations } from "use-intl"
import { DateDisplay } from "../../../../DataDisplay/DateDisplay/DateDisplay.tsx"
import type { SearchColumn } from "../../../../DataDisplay/Search/Search.ts"
import {
  SearchActionGroup,
  SearchActionsContainer,
  SearchMainLayout,
} from "../../../../DataDisplay/Search/SearchActionsContainer.tsx"
import { SearchProvider, useSearch } from "../../../../DataDisplay/Search/SearchContext.tsx"
import type { SearchEmptyProps } from "../../../../DataDisplay/Search/SearchEmpty.tsx"
import { SearchEmpty } from "../../../../DataDisplay/Search/SearchEmpty.tsx"
import { SearchPagination } from "../../../../DataDisplay/Search/SearchPagination.tsx"
import {
  SearchSelection,
  SearchSelectionActionItem,
  SearchSelectionContent,
  SearchSelectionTrigger,
} from "../../../../DataDisplay/Search/SearchSelectionActions.tsx"
import { SearchTable } from "../../../../DataDisplay/Search/SearchTable.tsx"
import { useSearchGrouping } from "../../../../DataDisplay/Search/useSearchGrouping.ts"
import { useSearchSort } from "../../../../DataDisplay/Search/useSearchSort.ts"
import { Button } from "../../../../Design/Button/Button.tsx"
import { Dialog } from "../../../../Design/Dialog/Dialog.tsx"
import type { DialogConfirmContentProps } from "../../../../Design/Dialog/DialogConfirmContent.tsx"
import { DialogConfirmContent } from "../../../../Design/Dialog/DialogConfirmContent.tsx"
import { useBoolean } from "../../../../Hook/useBoolean.ts"
import { UserAssociationsBadges } from "./UserAssociationsBadges.tsx"
import { UserLastConnection } from "./UserLastConnection.tsx"
import {
  UserRoleBadge,
  UserRoleIcon,
} from "../../../../DataDisplay/AuthUser/UserRoleBadge/UserRoleBadge.tsx"

const INITIAL_COLUMN_VISIBILITY = { i18nLocale: false, timezone: false }

const USER_ROLE_UPDATE_DIALOG_PROPS = {
  superAdministrator: { variant: "warning", isReversible: false },
  associationAdministrator: { variant: "success", isReversible: true },
} as const satisfies Record<UserRole, Pick<DialogConfirmContentProps, "variant" | "isReversible">>

const getUserRowId = (user: UserSearchItem): string => {
  return user.id
}

const getAssociationsGroupKey = (user: UserSearchItem): string | null => {
  if (user.role === "superAdministrator") {
    return user.role
  }
  if (user.associations.length <= 0) {
    return null
  }
  return getCanonicalSet(
    user.associations.map((association) => {
      return association.id
    }),
  ).join(",")
}

interface UserSearchRoleActionsProps {
  isRoleUpdating: boolean
  onRoleUpdate: (userUpdateRole: UserUpdateRole) => Promise<boolean>
}
const UserSearchRoleActions: React.FC<UserSearchRoleActionsProps> = (props) => {
  const { isRoleUpdating, onRoleUpdate } = props
  const t = useTranslations()
  const { setRowSelection } = useSearch()
  const { value: isDialogOpen, setValue: setIsDialogOpen, setFalse: closeDialog } = useBoolean()
  const [userUpdateRole, setUserUpdateRole] = useState<UserUpdateRole | null>(null)

  return (
    <>
      <SearchSelection>
        <SearchSelectionTrigger />

        <SearchSelectionContent>
          {USER_ROLES.map((role) => {
            return (
              <SearchSelectionActionItem
                key={role}
                icon={<UserRoleIcon role={role} />}
                onAction={(userIds) => {
                  setUserUpdateRole({ userIds, role })
                  setIsDialogOpen(true)
                }}
              >
                {t(`User.updateRole.${role}.action`)}
              </SearchSelectionActionItem>
            )
          })}
        </SearchSelectionContent>
      </SearchSelection>

      {userUpdateRole == null ? (
        <></>
      ) : (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogConfirmContent
            title={t(`User.updateRole.${userUpdateRole.role}.action`)}
            areYouSureText={t(`User.updateRole.${userUpdateRole.role}.description`, {
              count: userUpdateRole.userIds.length,
            })}
            confirmText={t("actions.confirm")}
            variant={USER_ROLE_UPDATE_DIALOG_PROPS[userUpdateRole.role].variant}
            isReversible={USER_ROLE_UPDATE_DIALOG_PROPS[userUpdateRole.role].isReversible}
            isLoading={isRoleUpdating}
            onConfirm={async () => {
              const isRoleUpdated = await onRoleUpdate(userUpdateRole)
              if (isRoleUpdated) {
                closeDialog()
                setRowSelection({})
              }
            }}
          >
            <p className="text-center text-sm text-content-secondary">
              {t("User.updateRole.untouched")}
            </p>
          </DialogConfirmContent>
        </Dialog>
      )}
    </>
  )
}

export interface UserSearchUIProps {
  items: UserSearchItem[]
  authenticatedUser: Pick<UserInfo, "id" | "role">

  paginationInformation: PaginationInformation
  isLoading: boolean
  isError: boolean

  query: UserSearchQuery["query"]
  hasActiveFilters: boolean
  onFiltersReset: SearchEmptyProps["onFiltersReset"]

  sortBy: UserSortableField
  sortDirection: SortDirection
  onSortChange: (sort: { sortBy: UserSortableField; sortDirection: SortDirection }) => void

  groupBy: UserGroupableField | null
  onGroupByChange: (groupBy: UserGroupableField | null) => void

  goToPage: (page: number) => void | Promise<void>

  isRoleUpdating: boolean
  onRoleUpdate: UserSearchRoleActionsProps["onRoleUpdate"]
}

export const UserSearchUI: React.FC<UserSearchUIProps> = (props) => {
  const {
    items,
    authenticatedUser,
    paginationInformation,
    isLoading,
    isError,
    query,
    hasActiveFilters,
    onFiltersReset,
    sortBy,
    sortDirection,
    onSortChange,
    groupBy,
    onGroupByChange,
    goToPage,
    isRoleUpdating,
    onRoleUpdate,
  } = props
  const t = useTranslations()

  const canManageUsers = authenticatedUser.role === "superAdministrator"

  const columns = useMemo((): Array<SearchColumn<UserSearchItem>> => {
    return [
      {
        accessorKey: "displayName",
        header: t("User.displayName.label"),
        cell: ({ row, getValue }) => {
          return (
            <Button variant="link" asChild>
              <Link to="/user/users/$userId" params={{ userId: row.original.id }}>
                {getValue<UserSearchItem["displayName"]>()}
              </Link>
            </Button>
          )
        },
      },
      {
        accessorKey: "email",
        header: t("User.email.label"),
      },
      {
        accessorKey: "role",
        header: t("User.role.label"),
        cell: ({ getValue }) => {
          return <UserRoleBadge role={getValue<UserSearchItem["role"]>()} />
        },
      },
      {
        id: "associations",
        accessorFn: getAssociationsGroupKey,
        header: t("User.associations.label"),
        cell: ({ row }) => {
          return <UserAssociationsBadges user={row.original} />
        },
      },
      {
        accessorKey: "i18nLocale",
        header: t("i18n.language"),
        cell: ({ getValue }) => {
          return I18N_LOCALE_LABELS[getValue<UserSearchItem["i18nLocale"]>()]
        },
      },
      {
        accessorKey: "timezone",
        header: t("User.timezone.label"),
        cell: ({ getValue }) => {
          return getTimezoneLabel(getValue<UserSearchItem["timezone"]>())
        },
      },
      {
        accessorKey: "createdAt",
        header: t("User.createdAt.label"),
        cell: ({ getValue }) => {
          return (
            <DateDisplay value={getValue<UserSearchItem["createdAt"]>()} variant="dateShortMonth" />
          )
        },
      },
      {
        accessorKey: "lastConnection",
        header: t("User.lastConnection.label"),
        enableGrouping: false,
        cell: ({ getValue }) => {
          return (
            <UserLastConnection lastConnection={getValue<UserSearchItem["lastConnection"]>()} />
          )
        },
      },
    ]
  }, [t])

  const sort = useSearchSort({
    sortableColumnIds: USER_SORTABLE_FIELDS,
    sortBy,
    sortDirection,
    onSortChange,
  })

  const grouping = useSearchGrouping({
    groupableColumnIds: USER_GROUPABLE_FIELDS,
    groupBy,
    onGroupByChange,
  })

  return (
    <SearchMainLayout>
      <SearchProvider
        preferencesKey="user.search.preferences"
        columns={columns}
        initialColumnVisibility={INITIAL_COLUMN_VISIBILITY}
        sort={sort}
        grouping={grouping}
        paginationInformation={paginationInformation}
        isLoading={isLoading}
        isError={isError}
      >
        <SearchTable
          items={items}
          columns={columns}
          getRowId={canManageUsers ? getUserRowId : undefined}
          getRowCanSelect={(user) => {
            return user.id !== authenticatedUser.id
          }}
          getRowSelectionTooltip={(user) => {
            return user.id === authenticatedUser.id ? t("User.updateRole.ownAccount") : null
          }}
          emptyState={
            <SearchEmpty
              query={query}
              hasActiveFilters={hasActiveFilters}
              onFiltersReset={onFiltersReset}
            />
          }
        />

        <SearchActionsContainer>
          <SearchActionGroup>
            {canManageUsers ? (
              <UserSearchRoleActions isRoleUpdating={isRoleUpdating} onRoleUpdate={onRoleUpdate} />
            ) : (
              <></>
            )}
          </SearchActionGroup>

          <SearchPagination
            paginationInformation={paginationInformation}
            isLoading={isLoading}
            goToPage={goToPage}
          />

          <SearchActionGroup>
            {canManageUsers ? (
              <Button className="shrink-0 gap-0 px-1.5 sm:gap-2 sm:px-4" asChild>
                <Link to="/user/users/create">
                  <Plus size={18} />
                  <span className="sr-only whitespace-nowrap sm:not-sr-only">
                    {t("User.create.title")}
                  </span>
                </Link>
              </Button>
            ) : (
              <></>
            )}
          </SearchActionGroup>
        </SearchActionsContainer>
      </SearchProvider>
    </SearchMainLayout>
  )
}

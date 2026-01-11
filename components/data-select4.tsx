import { useMemo, useRef, useState, useTransition } from "react"

import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
  ComboboxStatus,
  useComboboxFilter,
} from "./ui/combobox"
import { Spinner } from "./ui/spinner"

type DirectoryUser = {
  id: string
  name: string
  username: string
  email: string
  title: string
}

const allUsers: DirectoryUser[] = [
  {
    id: "leslie-alexander",
    name: "Leslie Alexander",
    username: "leslie",
    email: "leslie.alexander@example.com",
    title: "Product Manager",
  },
  {
    id: "kathryn-murphy",
    name: "Kathryn Murphy",
    username: "kathryn",
    email: "kathryn.murphy@example.com",
    title: "Marketing Lead",
  },
  {
    id: "courtney-henry",
    name: "Courtney Henry",
    username: "courtney",
    email: "courtney.henry@example.com",
    title: "Design Systems",
  },
  {
    id: "michael-foster",
    name: "Michael Foster",
    username: "michael",
    email: "michael.foster@example.com",
    title: "Engineering Manager",
  },
  {
    id: "lindsay-walton",
    name: "Lindsay Walton",
    username: "lindsay",
    email: "lindsay.walton@example.com",
    title: "Product Designer",
  },
]

export default function DataSelect4() {
  const [searchResults, setSearchResults] = useState<DirectoryUser[]>([])
  const [selectedValue, setSelectedValue] = useState<DirectoryUser | null>(null)
  const [searchValue, setSearchValue] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const { contains } = useComboboxFilter({ sensitivity: "base" })

  const abortControllerRef = useRef<AbortController | null>(null)

  const trimmedSearchValue = searchValue.trim()

  const items = useMemo(() => {
    if (
      !selectedValue ||
      searchResults.some((user) => user.id === selectedValue.id)
    ) {
      return searchResults
    }

    return [...searchResults, selectedValue]
  }, [searchResults, selectedValue])

  function getStatus() {
    if (isPending) {
      return (
        <span className="flex items-center justify-between gap-2 text-muted-foreground">
          Searching...
          <Spinner className="size-4.5 sm:size-4" />
        </span>
      )
    }

    if (error) {
      return error
    }

    if (trimmedSearchValue === "") {
      return selectedValue ? null : "Start typing to search people..."
    }

    if (searchResults.length === 0) {
      return `No matches for "${trimmedSearchValue}".`
    }

    return null
  }

  function getEmptyMessage() {
    if (
      trimmedSearchValue === "" ||
      isPending ||
      searchResults.length > 0 ||
      error
    ) {
      return null
    }

    return "Try a different search term."
  }

  return (
    <Combobox
      filter={null}
      items={items}
      itemToStringLabel={(item: unknown) => (item as DirectoryUser).name}
      onInputValueChange={(nextSearchValue, { reason }) => {
        setSearchValue(nextSearchValue)

        const controller = new AbortController()
        abortControllerRef.current?.abort()
        abortControllerRef.current = controller

        if (nextSearchValue === "") {
          setSearchResults([])
          setError(null)
          return
        }

        if (reason === "item-press") {
          return
        }

        startTransition(async () => {
          setError(null)

          const result = await searchUsers(nextSearchValue, contains)

          if (controller.signal.aborted) {
            return
          }

          startTransition(() => {
            setSearchResults(result.users)
            setError(result.error)
          })
        })
      }}
      onOpenChangeComplete={(open) => {
        if (!open && selectedValue) {
          setSearchResults([selectedValue])
        }
      }}
      onValueChange={(nextSelectedValue: unknown) => {
        setSelectedValue(nextSelectedValue as DirectoryUser)
        setSearchValue("")
        setError(null)
      }}
    >
      <ComboboxInput placeholder="e.g. Michael" showClear />

      <ComboboxPopup aria-busy={isPending || undefined}>
        <ComboboxStatus>{getStatus()}</ComboboxStatus>
        <ComboboxEmpty>{getEmptyMessage()}</ComboboxEmpty>
        <ComboboxList>
          {(user: DirectoryUser) => (
            <ComboboxItem key={user.id} value={user}>
              <div className="flex w-full flex-col gap-1">
                <div className="font-medium">{user.name}</div>
                <div className="text-muted-foreground text-xs">
                  <span>@{user.username}</span>
                  <span>{user.title}</span>
                </div>
                <div>{user.email}</div>
              </div>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxPopup>
    </Combobox>
  )
}

async function searchUsers(
  query: string,
  filter: (item: string, query: string) => boolean,
): Promise<{ users: DirectoryUser[]; error: string | null }> {
  // Simulate network delay
  await new Promise((resolve) => {
    setTimeout(resolve, Math.random() * 500 + 100)
  })

  // Simulate occasional network errors (1% chance)
  if (Math.random() < 0.01 || query === "will_error") {
    return {
      users: [],
      error: "Failed to fetch people. Please try again.",
    }
  }

  const users = allUsers.filter((user) => {
    return (
      filter(user.name, query) ||
      filter(user.username, query) ||
      filter(user.email, query) ||
      filter(user.title, query)
    )
  })

  return {
    users,
    error: null,
  }
}

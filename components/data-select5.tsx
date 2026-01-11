import { useInfiniteQuery } from "@tanstack/react-query"
import { useEffect, useId, useMemo, useState } from "react"
import { useInView } from "react-intersection-observer"

import { getPaginatedData } from "@/features/examples/api"
import type { ItemExample } from "@/features/examples/types"
import useDebounceValue from "@/hooks/use-debounce-value"

import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
  ComboboxStatus,
} from "./ui/combobox"
import { Spinner } from "./ui/spinner"

export default function DataSelect5() {
  const queryKey = useId()

  const [search, setSearch] = useState("")
  const [selectedValue, setSelectedValue] = useState<ItemExample | null>(null)

  const debouncedSearch = useDebounceValue(search, 300)
  const trimmedSearch = debouncedSearch.trim()

  const [loadingRef, inView] = useInView()

  const {
    data,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: [queryKey, { search: trimmedSearch }],
    queryFn: (props) =>
      getPaginatedData({
        page: props.pageParam,
        limit: 30,
        search: trimmedSearch,
      }),
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination.hasNextPage) {
        return lastPage.pagination.page + 1
      }
      return undefined
    },
    initialPageParam: 1,
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: we only want this to run when inView changes
  useEffect(() => {
    if (inView && hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }, [inView])

  const items = useMemo(() => {
    const pages = data?.pages ?? []
    const allItems = pages.flatMap((page) => page.data)

    const exists = allItems.some((item) => item.id === selectedValue?.id)

    if (!selectedValue || exists) {
      return allItems
    }

    return [...allItems, selectedValue]
  }, [data, selectedValue])

  function getStatus() {
    if (isLoading) {
      return (
        <span className="flex items-center justify-between gap-2 text-muted-foreground">
          Searching...
          <Spinner className="size-4.5 sm:size-4" />
        </span>
      )
    }

    if (isError) {
      return "Failed to fetch items. Please try again."
    }

    if (trimmedSearch === "" && items.length === 0) {
      return selectedValue ? null : "Start typing to search items..."
    }

    if (trimmedSearch !== "" && items.length === 0) {
      return `No matches for "${trimmedSearch}".`
    }

    return null
  }

  function getEmptyMessage() {
    if (trimmedSearch === "" || isLoading || items.length > 0 || isError) {
      return null
    }

    return "Try a different search term."
  }

  return (
    <Combobox
      filter={null}
      items={items}
      itemToStringLabel={(item: unknown) => (item as ItemExample).title}
      onInputValueChange={(nextSearchValue, { reason }) => {
        setSearch(nextSearchValue)

        if (reason === "item-press") {
          return
        }
      }}
      onOpenChangeComplete={(open) => {
        if (!open && selectedValue) {
          setSearch("")
        }
      }}
      onValueChange={(nextSelectedValue: unknown) => {
        setSelectedValue(nextSelectedValue as ItemExample)
        setSearch("")
      }}
    >
      <ComboboxInput placeholder="e.g. Item 1" showClear />

      <ComboboxPopup aria-busy={isLoading || undefined}>
        <ComboboxStatus>{getStatus()}</ComboboxStatus>
        <ComboboxEmpty>{getEmptyMessage()}</ComboboxEmpty>
        <ComboboxList>
          {(item: ItemExample) => (
            <ComboboxItem key={item.id} value={item}>
              <div className="flex w-full flex-col gap-1">
                <div className="font-medium">{item.title}</div>
                <div className="text-muted-foreground text-xs">
                  {item.description}
                </div>
              </div>
            </ComboboxItem>
          )}
        </ComboboxList>

        {hasNextPage && (
          <div
            className="flex items-center justify-center py-2"
            ref={loadingRef}
          >
            {isFetchingNextPage && <Spinner className="size-4" />}
          </div>
        )}
      </ComboboxPopup>
    </Combobox>
  )
}

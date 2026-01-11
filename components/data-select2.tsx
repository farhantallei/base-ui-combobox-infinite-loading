import { Alert02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useInfiniteQuery } from "@tanstack/react-query"
import { Fragment, useEffect, useId, useMemo, useState } from "react"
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

export default function DataSelect2() {
  const queryKey = useId()

  const [search, setSearch] = useState("")

  const debouncedSearch = useDebounceValue(search, 300)
  const [loadingRef, inView] = useInView()

  const {
    data,
    status,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: [
      queryKey,
      {
        keyword: debouncedSearch,
        // ...options,
      },
    ],
    queryFn: (props) =>
      getPaginatedData({ page: props.pageParam, limit: 30, search }),
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination.hasNextPage) {
        return lastPage.pagination.page + 1
      }
      return undefined
    },
    initialPageParam: 1,
  })

  const [selectedValue, setSelectedValue] = useState<ItemExample | null>(null)

  // biome-ignore lint/correctness/useExhaustiveDependencies: we only want this to run when inView changes
  useEffect(() => {
    if (inView) {
      fetchNextPage()
    }
  }, [inView])

  const items = useMemo(() => {
    const pages = data?.pages ?? []

    const exists = pages.some((page) =>
      page.data.some((item) => item.id === selectedValue?.id),
    )

    if (!selectedValue || exists) {
      return pages.flatMap((page) => page.data)
    }

    return [...pages.flatMap((page) => page.data), selectedValue]
  }, [data, selectedValue])

  return (
    <Combobox
      filter={null}
      items={items}
      itemToStringLabel={(item: ItemExample) => item.title}
      onInputValueChange={(nextSearchValue, { reason }) => {
        setSearch(nextSearchValue)

        if (reason === "item-press") {
          return
        }
      }}
      onOpenChange={(open) => {
        if (!open) setSearch("")
      }}
      onValueChange={(nextSelectedValue) => {
        setSelectedValue(nextSelectedValue)
        setSearch("")
      }}
      openOnInputClick
    >
      <ComboboxInput
        aria-label="Search items"
        onChange={(e) => void setSearch(e.target.value)}
        placeholder="Search items…"
        showClear
      />
      <ComboboxPopup>
        <ComboboxEmpty>No items found.</ComboboxEmpty>

        <ComboboxList>
          {(item: ItemExample, index) => (
            <Fragment key={item.id}>
              <ComboboxItem value={item}>{item.title}</ComboboxItem>
              {index + 1 === items.length && hasNextPage ? (
                <ComboboxStatus
                  render={<div ref={!isFetchingNextPage ? loadingRef : null} />}
                >
                  <DataSelectSearching />
                </ComboboxStatus>
              ) : null}
            </Fragment>
          )}
        </ComboboxList>
        {isLoading ? (
          <ComboboxStatus>
            <DataSelectSearching />
          </ComboboxStatus>
        ) : null}
        {isError ? (
          <ComboboxStatus>
            <DataSelectError />
          </ComboboxStatus>
        ) : null}
      </ComboboxPopup>
    </Combobox>
  )
}

function DataSelectSearching() {
  return (
    <span className="flex items-center justify-between gap-2 text-muted-foreground">
      Searching...
      <Spinner className="size-4" />
    </span>
  )
}

function DataSelectError() {
  return (
    <span className="flex items-center justify-between gap-2 text-destructive">
      Failed to get data.
      <HugeiconsIcon className="size-4" icon={Alert02Icon} strokeWidth={2} />
    </span>
  )
}

<script setup lang="ts" generic="T extends { id: string }">
import type { TableColumn, TableFilters } from '~/utils/data-table'

const PAGE_SIZES = [10, 20, 50, 100]

const { columns, facets, initialFilters, label, rows, rowTo, search, searchLabel } = defineProps<{
  columns: TableColumn<T>[]
  facets: TableFacet[]
  initialFilters?: TableFilters
  label: string
  rows: T[]
  rowTo: (row: T) => string
  search?: string
  searchLabel?: string
}>()
defineSlots<Record<`cell-${string}`, (props: { row: T }) => unknown> & { actions?: (props: { row: T }) => unknown }>()

const table = useDataTable<T>({ columns: () => columns, data: () => rows })
table.filters.value = { ...initialFilters }

const { filters, hiddenColumns, isFiltered, pageCount, pageIndex, pageRows, pageSize, sortedRows, sorting } = table

function getFacetItems({ columnId, options }: TableFacet) {
  const counts = table.getFacets(columnId)
  return options.map((option) => ({ ...option, count: counts.get(option.value) ?? 0 }))
}

function toggleSorting(id: string) {
  const current = sorting.value
  if (current?.id !== id) sorting.value = { desc: false, id }
  else sorting.value = current.desc ? null : { desc: true, id }
}

function getAriaSort(id: string) {
  if (sorting.value?.id !== id) return undefined
  return sorting.value.desc ? 'descending' : 'ascending'
}

function getSortIcon(id: string) {
  if (sorting.value?.id !== id) return 'i-lucide-chevrons-up-down'
  return sorting.value.desc ? 'i-lucide-arrow-down' : 'i-lucide-arrow-up'
}

interface TableFacet {
  columnId: string
  options: { icon?: string; label: string; value: string }[]
  title: string
}
</script>

<template>
  <div class="space-y-3">
    <div class="flex flex-wrap items-center gap-2">
      <UInput
        v-if="search"
        :model-value="String(filters[search] ?? '')"
        icon="i-lucide-search"
        :placeholder="searchLabel"
        :aria-label="searchLabel"
        class="min-w-40 flex-1 sm:max-w-64"
        @update:model-value="table.setFilter(search, String($event))"
      />
      <USelectMenu
        v-for="facet in facets"
        :key="facet.columnId"
        :model-value="(filters[facet.columnId] as string[] | undefined) ?? []"
        :items="getFacetItems(facet)"
        value-key="value"
        multiple
        :search-input="facet.options.length > 8"
        :placeholder="facet.title"
        :aria-label="facet.title"
        class="min-w-28"
        :ui="{ content: 'min-w-48' }"
        @update:model-value="table.setFilter(facet.columnId, $event as string[])"
      >
        <template #item-trailing="{ item }">
          <span class="text-muted text-xs tabular-nums">{{ (item as { count: number }).count }}</span>
        </template>
      </USelectMenu>
      <UButton
        v-if="isFiltered"
        color="neutral"
        variant="ghost"
        icon="i-lucide-x"
        :label="$t('table.reset')"
        @click="table.resetFilters()"
      />
      <UDropdownMenu
        class="ms-auto max-sm:hidden"
        :content="{ align: 'end' }"
        :items="
          table.hideableColumns.value.map((column) => ({
            checked: !hiddenColumns.has(column.id),
            label: $t(column.title!),
            onSelect: (event: Event) => event.preventDefault(),
            onUpdateChecked: (checked: boolean) => table.setColumnVisible(column.id, checked),
            type: 'checkbox' as const,
          }))
        "
      >
        <UButton color="neutral" variant="outline" icon="i-lucide-columns-3" :label="$t('table.columns')" />
      </UDropdownMenu>
    </div>

    <div class="border-default overflow-x-auto rounded-lg border">
      <table class="w-full text-sm" :aria-label="label">
        <thead class="bg-muted text-muted">
          <tr>
            <th
              v-for="column in table.visibleColumns.value"
              :key="column.id"
              scope="col"
              class="px-3 py-2 text-start font-medium whitespace-nowrap"
              :aria-sort="getAriaSort(column.id)"
            >
              <button
                type="button"
                class="hover:text-highlighted inline-flex min-h-6 items-center gap-1 rounded-sm"
                @click="toggleSorting(column.id)"
              >
                {{ $t(column.title!) }}
                <UIcon :name="getSortIcon(column.id)" class="size-3.5" aria-hidden="true" />
              </button>
            </th>
            <th v-if="$slots.actions" scope="col" class="w-px px-3 py-2">
              <span class="sr-only">{{ $t('table.actions') }}</span>
            </th>
          </tr>
        </thead>
        <tbody class="divide-default divide-y">
          <tr v-for="row in pageRows" :key="row.id">
            <td v-for="(column, index) in table.visibleColumns.value" :key="column.id" class="max-w-72 px-3 py-2">
              <NuxtLink
                v-if="index === 0"
                :to="rowTo(row)"
                class="text-highlighted hover:text-accent flex min-h-8 min-w-0 items-center gap-2 rounded-sm font-medium"
              >
                <slot :name="`cell-${column.id}`" :row="row" />
              </NuxtLink>
              <slot v-else :name="`cell-${column.id}`" :row="row" />
            </td>
            <td v-if="$slots.actions" class="px-3 py-1 text-end whitespace-nowrap">
              <slot name="actions" :row="row" />
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="sortedRows.length === 0" class="text-muted p-6 text-center text-sm">{{ $t('table.empty') }}</p>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-muted text-sm" role="status">{{ $t('table.results', sortedRows.length) }}</p>
      <div v-if="sortedRows.length > PAGE_SIZES[0]!" class="flex items-center gap-3">
        <USelect
          v-model="pageSize"
          :items="PAGE_SIZES"
          size="sm"
          :aria-label="$t('table.perPage')"
          class="max-sm:hidden"
        />
        <UPagination
          v-if="pageCount > 1"
          :page="pageIndex + 1"
          :items-per-page="pageSize"
          :total="sortedRows.length"
          :sibling-count="0"
          size="sm"
          :aria-label="$t('table.pages')"
          @update:page="pageIndex = $event - 1"
        />
      </div>
    </div>
  </div>
</template>

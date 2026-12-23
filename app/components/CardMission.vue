<script setup lang="ts">
	
	const { formatNumber } = useFormatNumber()

	const appPath = useAppPath()

	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()	

	// Data

    const props = defineProps([ 'id' ])

	const item = computed(() => gameStore.itemMap[props.id])

	const manuals = computed(() => {

		const results = []

		for (const manual of gameStore.manuals) {
			for (const output of manual.outputs) {
				if (output.id === props.id)
					results.push(manual)
			}
		}

		return results
	})

</script>

<template>

	<UCollapsible class="ring ring-accented rounded-md bg-neutral-900 flex flex-col w-full">

		<UButton variant="subtle" color="neutral" trailing-icon="i-lucide-chevron-down" class="ring-0 py-2 flex items-center gap-3">

			<div class="flex-1 flex items-center gap-1.5">
				<img :src="appPath(gameStore.itemImgs[item?.id ?? ''] ?? '')" class="size-4" />
				<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[item?.id ?? ''] ?? '') }}</span>
			</div>

		</UButton>

		<template #content>

			<div class="p-3">
				<span class="text-xs text-muted italic">{{ $t('desc.' + (item?.id ?? '')) }}</span>
			</div>

			<div v-for="manual in manuals" :key="manual.id" class="p-3 space-y-2">

				<div class="flex-1 grid grid-cols-5 gap-1">
					<UTooltip v-for="input in manual.inputs" :key="input.id" :text="$t(gameStore.itemNames[input.id] ?? '')">
						<UBadge size="sm" variant="outline"
							:color="(gameStore.itemMap[input.id]?.count ?? 0) >= input.count * manual.selectedCount ? 'success' : 'error'"
							:avatar="{ src:gameStore.itemImgs[input.id] }"
							:label="formatNumber(input.count * manual.selectedCount)" />
					</UTooltip>
				</div>

				<div class="flex justify-end gap-3">

					<UButton variant="subtle" size="xs"
						:label="$t('labels.complete')"
						:color="gameStore.canManualStart(manual, manual.selectedCount) !== 0 ? 'neutral' : 'primary'"
						:disabled="gameStore.canManualStart(manual, manual.selectedCount) !== 0"
						@click="gameStore.manualStart(manual, manual.selectedCount)" />

				</div>

			</div>

		</template>

	</UCollapsible>

</template>
<script setup lang="ts">
	
	import { computed } from 'vue'
	
	const { formatNumber } = useFormatNumber()

	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()

	const props = defineProps<{
		itemId: string
	}>()

	const manuals = computed(() => {

		const results = []

		for (const manual of gameStore.manuals) {

			if (!gameStore.unlockedManualIds.includes(manual.id)) continue

			for (const output of manual.outputs) {
				if (output.id === props.itemId)
					results.push(manual)
			}
		}

		return results
	})

	function getManualProgress(manual: any): number {

		const totalDuration = manual.seconds * manual.processCount
		if (!manual.isProcessing || totalDuration <= 0) return 0

		return Math.min(100, Math.max(0, ((totalDuration - manual.remainingSeconds) / totalDuration) * 100))
	}

</script>

<template>

	<div v-if="manuals && manuals.length > 0" class="space-y-2">

		<div class="flex items-center justify-between gap-2">

			<h3 class="text-md font-semibold text-muted">{{ $t('item.manuals') }}</h3>

			<div class="flex items-center gap-1">					
				<UButton v-for="count in gameStore.selectedItem.manualCounts" size="xs"
					:variant="gameStore.selectedItem.manualSelectedCount == count ? 'subtle' : 'soft'"
					:color="gameStore.selectedItem.manualSelectedCount == count ? 'primary' : 'neutral'"
					@click="gameStore.selectedItem.manualSelectedCount = count">
					<span class="text-[10px]">x{{ count }}</span>
				</UButton>
			</div>

		</div>

		<div v-for="manual in manuals" :key="manual.id" class="ring ring-default rounded-md bg-neutral-900 p-3 space-y-2">

			<div class="space-y-1">

				<h4 class="text-xs font-semibold text-neutral-400">{{ $t('item.manualInputs') }}</h4>

				<div v-if="!manual.inputs" class="py-1.5 text-xs italic text-muted">{{ $t('item.noInput') }}</div>
				<div v-else class="grid grid-cols-2 gap-2">

					<UButton v-for="input in manual.inputs" :key="input.id"
						color="neutral" variant="soft" size="sm"
						@click="gameStore.selectItem(input.id)"
						class="flex items-center gap-2">
						<img :src="gameStore.itemImgs[input.id]" class="size-3" />
						<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[input.id]) }}</span>
						<span>
							<span :class="gameStore.itemMap[input.id].count < input.count * gameStore.selectedItem.manualSelectedCount ? 'text-error' : 'text-success'">{{ formatNumber(gameStore.itemMap[input.id].count) }}</span>
							<span class="text-muted"> | </span>
							<span>{{ formatNumber(input.count * gameStore.selectedItem.manualSelectedCount) }}</span>
						</span>
					</UButton>
				
				</div>

			</div>

			<USeparator />

			<div class="flex items-center gap-2">

				<div class="flex-1 flex flex-col items-end gap-1">

					<div class="w-full flex justify-end gap-2">

						<div class="flex-1 text-xs">
							<span v-if="gameStore.selectedItem.count >= gameStore.maxCapacities[gameStore.selectedItem.id]" class="text-error italic">Output is full</span>
							<span v-else-if="manual.isProcessing" class="text-success italic">Running &middot; At 100%</span>
							<span v-else class="text-muted italic">Stopped</span>
						</div>

						<span v-if="manual.isProcessing" class="text-end text-xs text-primary">{{ formatTime(manual.remainingSeconds) }}</span>
						<span v-else class="text-end text-xs text-muted">{{ formatTime(manual.seconds * gameStore.selectedItem.manualSelectedCount) }}</span>

					</div>

					<UProgress :model-value="getManualProgress(manual)" size="sm" color="primary" class="flex-1" />

				</div>
				
				<UButton v-if="gameStore.canManualCancel(manual) === 0" color="error" variant="subtle" icon="i-lucide-square" size="sm"
					@click="gameStore.manualCancel(manual)" />
				
				<UButton v-else-if="gameStore.canManualStart(manual, gameStore.selectedItem.manualSelectedCount) === 0" color="primary" variant="subtle" icon="i-lucide-play" size="sm"
					@click="gameStore.manualStart(manual, gameStore.selectedItem.manualSelectedCount)" />

				<UButton v-else color="neutral" variant="subtle" icon="i-lucide-play" disabled  size="sm" />

			</div>

		</div>

	</div>

</template>
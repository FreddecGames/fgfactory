<script setup lang="ts">
	
	import { computed } from 'vue'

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

			<h3 class="text-sm font-semibold text-default">{{ $t('item.manuals') }}</h3>

			<div class="flex items-center gap-1">					
				<UButton v-for="count in gameStore.selectedItem.manualCounts" size="xs"
					:variant="gameStore.selectedItem.manualSelectedCount == count ? 'subtle' : 'soft'"
					:color="gameStore.selectedItem.manualSelectedCount == count ? 'primary' : 'neutral'"
					@click="gameStore.selectedItem.manualSelectedCount = count">
					<span class="text-[10px]">x{{ count }}</span>
				</UButton>
			</div>

		</div>

		<div v-for="manual in manuals" :key="manual.id" class="rounded-md bg-neutral-800/50 p-2 space-y-2">

			<h4 class="text-xs font-semibold text-neutral-400">{{ $t('item.manualInputs') }}</h4>

			<div class="grid grid-cols-2 gap-2 items-end">

				<div class="flex flex-col gap-1 justify-end">

					<div v-if="!manual.inputs" class="py-1.5 text-xs italic text-muted">{{ $t('item.noInput') }}</div>

					<UButton v-for="input in manual.inputs" :key="input.id"
						color="neutral" variant="soft" size="sm"
						@click="gameStore.selectItem(input.id)"
						class="flex items-center gap-2">
						<img :src="gameStore.itemImgs[input.id]" class="size-3" />
						<span class="flex-1 text-start">{{ $t(gameStore.itemNames[input.id]) }}</span>
						<span :class="gameStore.itemMap[input.id].count < input.count * gameStore.selectedItem.manualSelectedCount ? 'text-error' : 'text-success'">{{ gameStore.itemMap[input.id].count.toFixed(1) }} / {{ input.count * gameStore.selectedItem.manualSelectedCount }}</span>
					</UButton>

				</div>

				<div class="flex items-center gap-2">

					<div class="flex-1 flex flex-col items-end gap-1">

						<div class="w-full flex justify-end gap-2">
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
	</div>

</template>
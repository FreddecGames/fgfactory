<script setup lang="ts">
	
	const { formatNumber } = useFormatNumber()
	const { formatTime } = useFormatTime()

	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()	

	// Data

    const props = defineProps([ 'id' ])

	const countPopoverOpen = ref<Record<string, boolean>>({})

	const manuals = computed(() => {

		const results = []

		for (const manual of gameStore.manuals) {

			if (!gameStore.unlockedManualIds.includes(manual.id)) continue

			for (const output of manual.outputs) {
				if (output.id === props.id)
					results.push(manual)
			}
		}

		return results
	})

	const manualProgress = (manual: (typeof gameStore.manuals)[number]): number => {

		const totalSeconds = manual.seconds * manual.processCount

		if (!manual.isProcessing || totalSeconds <= 0) return 0

		return Math.min(100, Math.max(0, ((totalSeconds - manual.remainingSeconds) / totalSeconds) * 100))
	}

	const selectManualCount = (manual: (typeof gameStore.manuals)[number], count: number): void => {

		manual.selectedCount = count
		countPopoverOpen.value[manual.id] = false
	}

</script>

<template>

	<div v-if="manuals && manuals.length > 0">

		<USeparator />

		<div class="p-3 space-y-2">

			<h3 class="text-xs italic text-muted">{{ $t('labels.manuals') }}</h3>

			<div v-for="manual in manuals" :key="manual.id" class="space-y-1">

				<div class="flex items-end gap-3">

					<div class="flex-1 grid grid-cols-3 gap-1">
						<UTooltip v-for="input in manual.inputs" :key="input.id" :text="$t(gameStore.itemNames[input.id] ?? '')">
							<UBadge size="sm" variant="outline"
								:color="(gameStore.itemMap[input.id]?.count ?? 0) >= input.count * manual.selectedCount ? 'success' : 'error'"
								:avatar="{ src:gameStore.itemImgs[input.id] }"
								:label="formatNumber(input.count * manual.selectedCount)" />
						</UTooltip>
					</div>

					<UPopover v-model:open="countPopoverOpen[manual.id]">

						<UButton variant="subtle" color="neutral" size="xs" trailing-icon="i-lucide-chevron-down"
							:disabled="manual.isProcessing">
							{{ manual.selectedCount }}
						</UButton>

						<template #content>
							<UCard :ui="{ body: 'p-3 sm:p-3' }">
								<div class="flex items-center gap-1">
									<UButton v-for="count in manual.counts" :key="count" class="w-8 justify-center"
										variant="subtle" size="xs" :color="manual.selectedCount === count ? 'primary' : 'neutral'"
										@click="selectManualCount(manual, count)">
										{{ count }}
									</UButton>
								</div>
							</UCard>
						</template>

					</UPopover>

					<div class="flex items-center gap-1.5">

						<span class="text-xs">{{ formatTime(manual.isProcessing ? manual.remainingSeconds : manual.seconds * manual.selectedCount) }}</span>

						<UButton v-if="manual.isProcessing"
							color="error" variant="subtle" icon="i-lucide-x" size="xs"
							@click="gameStore.manualCancel(manual)" />

						<UButton v-else
							variant="subtle" icon="i-lucide-play" size="xs"
							:color="gameStore.canManualStart(manual, manual.selectedCount) !== 0 ? 'neutral' : 'primary'"
							:disabled="gameStore.canManualStart(manual, manual.selectedCount) !== 0"
							@click="gameStore.manualStart(manual, manual.selectedCount)" />
					</div>

				</div>

				<UProgress size="xs" color="primary" class="w-full" :model-value="manualProgress(manual)" />

			</div>

		</div>

	</div>

</template>

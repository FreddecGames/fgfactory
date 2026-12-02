<script setup lang="ts">
	
	import { computed } from 'vue'
	
	const { formatNumber } = useFormatNumber()

	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()

	const props = defineProps<{
		itemId: string
	}>()

	const prods = computed(() => {

		const results = []

		for (const prod of gameStore.prods) {

			if (!gameStore.unlockedProdIds.includes(prod.id)) continue

			for (const output of prod.outputs) {
				if (output.id === props.itemId)
					results.push(prod)
			}
		}

		return results
	})

	function getProdProgress(prod: any): number {

		const totalDuration = prod.seconds * prod.processCount
		if (!prod.isProcessing || totalDuration <= 0) return 0

		return Math.min(100, Math.max(0, ((totalDuration - prod.remainingSeconds) / totalDuration) * 100))
	}

</script>

<template>

	<div v-if="prods && prods.length > 0" class="space-y-2">

		<div class="flex items-center justify-between gap-2">

			<h3 class="text-xs uppercase font-semibold text-muted">{{ $t('item.prods') }}</h3>

			<div class="flex items-center gap-1">					
				<UButton v-for="count in gameStore.selectedItem.prodCounts" size="xs"
					:variant="gameStore.selectedItem.prodSelectedCount == count ? 'subtle' : 'soft'"
					:color="gameStore.selectedItem.prodSelectedCount == count ? 'primary' : 'neutral'"
					@click="gameStore.selectedItem.prodSelectedCount = count">
					<span class="text-[10px]">x{{ count }}</span>
				</UButton>
			</div>

		</div>

		<div v-for="prod in prods" :key="prod.id" class="ring ring-default rounded-md bg-neutral-900 p-2 space-y-2">

			<div class="grid grid-cols-2 gap-2">

				<UButton color="neutral" variant="soft" size="sm" block
					@click="gameStore.selectItem(prod.machineId)"
					class="flex items-center gap-2">
					<img :src="gameStore.itemImgs[prod.machineId]" class="size-3" />
					<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[prod.machineId]) }}</span>
					<UBadge v-if="gameStore.availableCounts[prod.machineId] >= gameStore.selectedItem.prodSelectedCount" variant="subtle" color="success" size="xs">{{ formatNumber(gameStore.availableCounts[prod.machineId]) }}</UBadge>
					<UBadge v-else variant="subtle" color="error" size="xs">{{ formatNumber(gameStore.availableCounts[prod.machineId]) }}</UBadge>
				</UButton>

				<div class="flex items-center gap-2 justify-end">

					<UButton :color="gameStore.canUnassignProdMachine(prod, gameStore.selectedItem.prodSelectedCount) === 0 ? 'error' : 'neutral'" variant="subtle" icon="i-lucide-minus" size="xs"
						:disabled="gameStore.canUnassignProdMachine(prod, gameStore.selectedItem.prodSelectedCount) !== 0"
						@click="gameStore.unassignProdMachine(prod, gameStore.selectedItem.prodSelectedCount)" />

					<span v-if="prod.assignedCount > 0" class="min-w-10 text-center text-xs">{{ formatNumber(prod.assignedCount) }}</span>
					<span v-else class="min-w-10 text-center text-xs text-muted">{{ formatNumber(prod.assignedCount) }}</span>

					<UButton :color="gameStore.canAssignProdMachine(prod, gameStore.selectedItem.prodSelectedCount) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-plus" size="xs"
						:disabled="gameStore.canAssignProdMachine(prod, gameStore.selectedItem.prodSelectedCount) !== 0"
						@click="gameStore.assignProdMachine(prod, gameStore.selectedItem.prodSelectedCount)" />

				</div>

			</div>

			<USeparator />

			<div class="grid grid-cols-2 gap-2">

				<div class="space-y-2">

					<h4 class="text-xs font-semibold text-neutral-400">{{ $t('item.prodInputs') }}</h4>
					<div class="space-y-1">

						<div v-if="!prod.inputs" class="py-1.5 text-xs italic text-muted">{{ $t('item.noInput') }}</div>

						<UButton v-for="input in prod.inputs" :key="input.id"
							color="neutral" variant="soft" size="sm" block
							@click="gameStore.selectItem(input.id)"
							class="flex items-center gap-2">
							<img :src="gameStore.itemImgs[input.id]" class="size-3" />
							<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[input.id]) }}</span>
							<span>
								<span :class="gameStore.linkMap[input.id + '_' + prod.id].count >= input.count * prod.assignedCount ? 'text-success' : 'text-error'">{{ formatNumber(gameStore.linkMap[input.id + '_' + prod.id].count) }}</span>
								<span class="text-muted"> | </span>
								<span :class="prod.assignedCount <= 0 ? 'text-muted' : ''">{{ formatNumber(input.count * prod.assignedCount) }}</span>
							</span>
						</UButton>

					</div>

				</div>

				<div class="space-y-2">

					<h4 class="text-xs font-semibold text-neutral-400">{{ $t('item.prodOutputs') }}</h4>
					<div class="space-y-1">

						<UButton v-for="output in prod.outputs" :key="output.id"
							color="neutral" variant="soft" size="sm" block
							@click="gameStore.selectItem(output.id)"
							class="flex items-center gap-2">

							<span class="flex-1 flex items-center gap-2">
								<img :src="gameStore.itemImgs[output.id]" class="size-3" />
								<UBadge size="xs" variant="subtle" color="neutral">+{{ formatNumber(output.count * prod.assignedCount) }}</UBadge>
							</span>

							<span>
								<span v-if="gameStore.itemMap[output.id].count >= gameStore.maxCapacities[output.id]" class="text-error font-semibold">{{ formatNumber(gameStore.itemMap[output.id].count) }}</span>
								<span v-else-if="gameStore.itemMap[output.id].count > 0" class="text-white font-semibold">{{ formatNumber(gameStore.itemMap[output.id].count) }}</span>
								<span v-else-if="gameStore.itemMap[output.id].count < 0" class="text-error font-semibold">{{ formatNumber(gameStore.itemMap[output.id].count) }}</span>
								<span v-else class="text-muted font-semibold">{{ formatNumber(gameStore.itemMap[output.id].count) }}</span>
								<span class="text-muted font-semibold"> / {{ formatNumber(gameStore.maxCapacities[output.id]) }}</span>
							</span>

						</UButton>

					</div>

				</div>

			</div>

			<div class="flex-1 flex flex-col items-end gap-1">

				<div class="w-full flex justify-end gap-2">
					<span v-if="prod.isProcessing" class="text-end text-xs text-primary">{{ formatTime(prod.remainingSeconds) }}</span>
					<span v-else class="text-end text-xs text-muted">{{ formatTime(prod.seconds * prod.assignedCount) }}</span>
				</div>

				<UProgress :model-value="getProdProgress(prod)" size="sm" color="primary" class="flex-1" />

			</div>


		</div>

	</div>

</template>
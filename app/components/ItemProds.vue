<script setup lang="ts">
	
	import { computed } from 'vue'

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

</script>

<template>

	<div v-if="prods && prods.length > 0" class="space-y-2">

		<div class="flex items-center justify-between gap-2">

			<h3 class="text-sm font-semibold text-default">{{ $t('item.prods') }}</h3>

			<div class="flex items-center gap-1">					
				<UButton v-for="count in gameStore.selectedItem.prodCounts" size="xs"
					:variant="gameStore.selectedItem.prodSelectedCount == count ? 'subtle' : 'soft'"
					:color="gameStore.selectedItem.prodSelectedCount == count ? 'primary' : 'neutral'"
					@click="gameStore.selectedItem.prodSelectedCount = count">
					<span class="text-[10px]">x{{ count }}</span>
				</UButton>
			</div>

		</div>

		<div v-for="prod in prods" :key="prod.id" class="rounded-md bg-neutral-800/50 p-2 space-y-2">

			<div class="grid grid-cols-2 gap-2">

				<UButton color="neutral" variant="soft" size="sm" block
					@click="gameStore.selectItem(prod.machineId)"
					class="flex items-center gap-2">
					<img :src="gameStore.itemImgs[prod.machineId]" class="size-3" />
					<span class="flex-1 text-start">{{ $t(gameStore.itemNames[prod.machineId]) }}</span>
					<UBadge v-if="gameStore.availableCounts[prod.machineId] > 0" variant="subtle" color="success" size="xs">{{ gameStore.availableCounts[prod.machineId] }}</UBadge>
					<UBadge v-else variant="subtle" color="neutral" size="xs" class="text-muted">{{ gameStore.availableCounts[prod.machineId] }}</UBadge>
				</UButton>

				<div class="flex items-center gap-2 justify-end">

					<UButton :color="gameStore.canUnassignProdMachine(prod, gameStore.selectedItem.prodSelectedCount) === 0 ? 'error' : 'neutral'" variant="subtle" icon="i-lucide-minus" size="xs"
						:disabled="gameStore.canUnassignProdMachine(prod, gameStore.selectedItem.prodSelectedCount) !== 0"
						@click="gameStore.unassignProdMachine(prod, gameStore.selectedItem.prodSelectedCount)" />

					<span v-if="prod.assignedCount > 0" class="min-w-10 text-center text-xs">{{ prod.assignedCount }}</span>
					<span v-else class="min-w-10 text-center text-xs text-muted">{{ prod.assignedCount }}</span>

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
							color="neutral" variant="soft" size="sm"
							@click="gameStore.selectItem(input.id)"
							class="flex items-center gap-2">
							<img :src="gameStore.itemImgs[input.id]" class="size-3" />
							<span class="flex-1 text-start">{{ $t(gameStore.itemNames[input.id]) }}</span>
							<span :class="gameStore.prodRates[input.id] < input.count * gameStore.selectedItem.prodSelectedCount ? 'text-error' : 'text-success'">{{ gameStore.prodRates[input.id] }} / {{ input.count * gameStore.selectedItem.prodSelectedCount }}</span>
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
							<img :src="gameStore.itemImgs[output.id]" class="size-3" />
							<span class="flex-1 text-start">{{ $t(gameStore.itemNames[output.id]) }}</span>
							<span class="text-success">+{{ output.count * gameStore.selectedItem.prodSelectedCount }}<small> /s</small></span>
						</UButton>

					</div>

				</div>

			</div>

		</div>

	</div>

</template>
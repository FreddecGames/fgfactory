<script setup lang="ts">
	
	const { formatNumber } = useFormatNumber()

	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()

</script>

<template>

	<template v-if="gameStore.selectedItem">

		<div v-if="gameStore.selectedItem.type === 'mission'" class="space-y-6">

			<!-- Mission Title -->
			<div class="space-y-2">

				<div class="flex items-center gap-2">
					<img :src="gameStore.itemImgs[gameStore.selectedItem.id]" :alt="$t(gameStore.itemNames[gameStore.selectedItem.id])" class="size-5 object-contain" />
					<h3 class="text-md font-bold text-white">{{ $t(gameStore.itemNames[gameStore.selectedItem.id]) }}</h3>
				</div>

				<div class="ring ring-default rounded-md bg-neutral-900 p-2">
					<span class="text-xs text-muted">{{ $t('desc.' + gameStore.selectedItem.id) }}</span>
				</div>

			</div>

			<!-- Mission Objectives -->
			<div v-if="gameStore.selectedItem.count < 1" class="space-y-2">

				<h4 class="text-xs uppercase font-semibold text-muted">{{ $t('mission.objectives') }}</h4>

				<div class="ring ring-default rounded-md bg-neutral-900 p-2 grid grid-cols-2 gap-2">

					<div class="flex flex-col gap-1 justify-end">

						<div v-if="!gameStore.selectedItem.costs || gameStore.selectedItem.costs.length === 0" class="py-1.5 text-xs italic text-muted">{{ $t('mission.noObjective') }}</div>

						<UButton v-for="cost in gameStore.selectedItem.costs" :key="cost.id"
							color="neutral" variant="soft" size="sm"
							@click="gameStore.selectItem(cost.id)"
							class="flex items-center gap-2">
							<img :src="gameStore.itemImgs[cost.id]" class="size-3" />
							<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[cost.id]) }}</span>
							<span :class="gameStore.itemMap[cost.id].count < cost.count ? 'text-error' : 'text-success'">{{ formatNumber(gameStore.itemMap[cost.id].count) }} / {{ formatNumber(cost.count) }}</span>
						</UButton>

					</div>

					<div class="flex flex-col gap-1 justify-end">
						<UButton variant="soft" icon="i-lucide-award" size="sm" block
							:label="$t('mission.complete')"
							:color="gameStore.canCompleteMission(gameStore.selectedItem) === 0 ? 'primary' : 'neutral'" 
							:disabled="gameStore.canCompleteMission(gameStore.selectedItem) !== 0"
							@click="gameStore.completeMission(gameStore.selectedItem)" />
					</div>

				</div>
			</div>
			<UButton v-else color="success" variant="subtle" size="sm" block
				icon="i-lucide-award" :disabled="true"
				:label="$t('mission.completed')" />

		</div>

		<div v-else-if="gameStore.selectedItem.type === 'item' || gameStore.selectedItem.type === 'energy'" class="space-y-6">

			<!-- Item Title -->
			<div class="space-y-2">

				<div class="flex items-center gap-2">
					<img :src="gameStore.itemImgs[gameStore.selectedItem.id]" :alt="$t(gameStore.itemNames[gameStore.selectedItem.id])" class="size-5 object-contain" />
					<h3 class="text-md font-bold text-white">{{ $t(gameStore.itemNames[gameStore.selectedItem.id]) }}</h3>
				</div>

				<div class="grid grid-cols-2 gap-2">

					<div class="ring ring-default rounded-md bg-neutral-900 p-2 text-xs space-y-1">

						<h4 class="text-xs font-semibold text-neutral-400">{{ $t('item.production') }}</h4>

						<span v-if="gameStore.prodRates[gameStore.selectedItem.id] > 0" class="text-success font-semibold">+{{ formatNumber(gameStore.prodRates[gameStore.selectedItem.id]) }} /s</span>
						<span v-else-if="gameStore.prodRates[gameStore.selectedItem.id] < 0" class="text-error font-semibold">{{ formatNumber(gameStore.prodRates[gameStore.selectedItem.id]) }} /s</span>
						<span v-else class="text-muted font-semibold">{{ formatNumber(gameStore.prodRates[gameStore.selectedItem.id]) }} <small>/s</small></span>

					</div>

					<div class="ring ring-default rounded-md bg-neutral-900 p-2 text-xs space-y-1">

						<h4 class="text-xs font-semibold text-neutral-400">{{ $t('item.stock') }}</h4>

						<span v-if="gameStore.selectedItem.count >= gameStore.maxCapacities[gameStore.selectedItem.id]" class="text-error font-semibold">{{ formatNumber(gameStore.selectedItem.count) }}</span>
						<span v-else-if="gameStore.selectedItem.count > 0" class="text-white font-semibold">{{ formatNumber(gameStore.selectedItem.count) }}</span>
						<span v-else-if="gameStore.selectedItem.count < 0" class="text-error font-semibold">{{ formatNumber(gameStore.selectedItem.count) }}</span>
						<span v-else class="text-muted font-semibold">{{ formatNumber(gameStore.selectedItem.count) }}</span>

						<span class="text-muted font-semibold"> / {{ formatNumber(gameStore.maxCapacities[gameStore.selectedItem.id]) }}</span>

					</div>
					
				</div>

			</div>

			<!-- Item Prods -->
			<ItemProds :itemId="gameStore.selectedItem.id" />

			<!-- Item Links -->
			<ItemLinks :itemId="gameStore.selectedItem.id" />

			<!-- Item Manuals -->
			<ItemManuals :itemId="gameStore.selectedItem.id" />

		</div>

		<div v-else-if="gameStore.selectedItem.type === 'machine' || gameStore.selectedItem.type === 'conveyor' || gameStore.selectedItem.type === 'storer'" class="space-y-6">

			<!-- Machine Title -->
			<div class="space-y-1">

				<div class="flex items-center gap-2">
					<img :src="gameStore.itemImgs[gameStore.selectedItem.id]" :alt="$t(gameStore.itemNames[gameStore.selectedItem.id])" class="size-5 object-contain" />
					<h3 class="text-md font-bold text-white">{{ $t(gameStore.itemNames[gameStore.selectedItem.id]) }}</h3>
				</div>

				<div class="grid grid-cols-2 gap-2">

					<div class="ring ring-default rounded-md bg-neutral-900 p-2 text-xs space-y-1">

						<h4 class="text-xs font-semibold text-neutral-400">{{ $t('machine.available') }}</h4>

						<UBadge v-if="gameStore.availableCounts[gameStore.selectedItem.id] > 0" variant="subtle" color="success" size="xs">{{ formatNumber(gameStore.availableCounts[gameStore.selectedItem.id]) }}</UBadge>
						<UBadge v-else variant="subtle" color="neutral" size="xs">{{ formatNumber(gameStore.availableCounts[gameStore.selectedItem.id]) }}</UBadge>

					</div>

					<div class="ring ring-default rounded-md bg-neutral-900 p-2 text-xs space-y-1">

						<h4 class="text-xs font-semibold text-neutral-400">{{ $t('machine.stock') }}</h4>

						<span v-if="gameStore.selectedItem.count >= gameStore.maxCapacities[gameStore.selectedItem.id]" class="text-error font-medium">{{ formatNumber(gameStore.selectedItem.count) }}</span>
						<span v-else-if="gameStore.selectedItem.count > 0" class="text-white font-medium">{{ formatNumber(gameStore.selectedItem.count) }}</span>
						<span v-else-if="gameStore.selectedItem.count < 0" class="text-error font-medium">{{ formatNumber(gameStore.selectedItem.count) }}</span>
						<span v-else class="text-muted font-medium">{{ formatNumber(gameStore.selectedItem.count) }}</span>

						<span v-if="gameStore.maxCapacities[gameStore.selectedItem.id] !== Infinity" class="text-muted font-medium"> / {{ formatNumber(gameStore.maxCapacities[gameStore.selectedItem.id]) }}</span>

					</div>

				</div>

			</div>

			<!-- Machine Manuals -->
			<ItemManuals :itemId="gameStore.selectedItem.id" />

		</div>

	</template>
	
	<div v-else class="py-1.5 text-xs italic text-muted">{{ $t('item.noItem') }}</div>

</template>
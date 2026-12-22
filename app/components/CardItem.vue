<script setup lang="ts">
	
	const { formatNumber } = useFormatNumber()

	const appPath = useAppPath()

	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()	

	// Data

    const props = defineProps([ 'id' ])

	const item = computed(() => gameStore.itemMap[props.id])

	const prods = computed(() => {

		const results = []

		for (const prod of gameStore.prods) {

			for (const output of prod.outputs) {
				if (output.id === props.id)
					results.push(prod)
			}
		}

		return results
	})

	const storages = computed(() => {

		const results = []

		for (const storage of gameStore.storages) {

			if (storage.itemId === props.id)
				results.push(storage)
		}

		return results
	})

	const inputs = computed(() => {

		const results = []

		for (const link of gameStore.links) {

			if (link.destId === props.id)
				results.push(link)
		}

		return results
	})

	const outputs = computed(() => {

		const results = []

		for (const link of gameStore.links) {

			if (link.sourceId === props.id)
				results.push(link)
		}

		return results
	})

</script>

<template>

	<UCollapsible class="ring ring-default rounded-md bg-neutral-900 flex flex-col w-full">

		<UButton variant="subtle" color="neutral" trailing-icon="i-lucide-chevron-down" class="ring-0 p-3 flex items-center gap-3">

			<div class="flex-1 flex items-center gap-1.5">
				<img :src="appPath(gameStore.itemImgs[item?.id ?? ''] ?? '')" class="size-5" />
				<span class="text-start truncate">{{ $t(gameStore.itemNames[item?.id ?? ''] ?? '') }}</span>
			</div>

			<UBadge size="sm" variant="outline" :color="(gameStore.prodRates?.[item?.id ?? ''] ?? 0) > 0 ? 'success' : (gameStore.prodRates?.[item?.id ?? ''] ?? 0) < 0 ? 'error' : 'neutral'">
				<span :class="{ 'text-muted':gameStore.prodRates[item?.id ?? ''] === 0 }"><small v-if="(gameStore.prodRates?.[item?.id ?? ''] ?? 0) > 0">+</small>{{ gameStore.prodRates[item?.id ?? ''] }} <small>/s</small></span>
			</UBadge>

			<UBadge size="sm" variant="outline" :color="(item?.count ?? 0) >= (gameStore.maxCapacities?.[item?.id ?? ''] ?? 0) ? 'error' : 'neutral'">
				<span :class="{ 'text-muted':item?.count === 0 }">{{ item?.count }} / {{ gameStore.maxCapacities?.[item?.id ?? ''] ?? 0 }}</span>
			</UBadge>

		</UButton>

		<template #content>

			<div v-if="(prods && prods.length > 0) || (storages && storages.length > 0)">

				<USeparator />

				<div class="p-3 space-y-2">

					<div v-for="prod in prods" :key="prod.id" class="space-y-1">
						<div class="flex items-center gap-3">

							<div class="flex-1 flex items-center gap-1.5">
								<span class="text-xs text-start truncate">{{ $t('labels.prods') }}</span>
							</div>

							<UTooltip :text="$t(gameStore.itemNames[prod.machineId] ?? '')">
								<UBadge size="sm" variant="outline"
									:color="(gameStore.availableCounts[prod.machineId] ?? 0) >= prod.selectedCount ? 'success' : 'error'"
									:avatar="{ src:gameStore.itemImgs[prod.machineId] }"
									:label="formatNumber(gameStore.availableCounts[prod.machineId] ?? 0)" />
							</UTooltip>

							<div class="flex items-center gap-2 justify-end">

								<UButton :color="gameStore.canUnassignProdMachine(prod, prod.selectedCount ?? 0) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-minus" size="xs"
									:disabled="gameStore.canUnassignProdMachine(prod, prod.selectedCount ?? 0) !== 0"
									@click="gameStore.unassignProdMachine(prod, prod.selectedCount ?? 0)" />

								<span v-if="prod.assignedCount > 0" class="min-w-6 text-center text-xs">{{ formatNumber(prod.assignedCount) }}</span>
								<span v-else class="min-w-6 text-center text-xs text-muted">{{ formatNumber(prod.assignedCount) }}</span>

								<UButton :color="gameStore.canAssignProdMachine(prod, prod.selectedCount ?? 0) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-plus" size="xs"
									:disabled="gameStore.canAssignProdMachine(prod, prod.selectedCount ?? 0) !== 0"
									@click="gameStore.assignProdMachine(prod, prod.selectedCount ?? 0)" />

							</div>

						</div>
					</div>

					<div v-for="storage in storages" :key="storage.id" class="space-y-1">
						<div class="flex items-center gap-3">

							<div class="flex-1 flex items-center gap-1.5">
								<span class="text-xs text-start truncate">{{ $t('labels.storages') }}</span>
							</div>

							<UTooltip :text="$t(gameStore.itemNames[storage.storerId] ?? '')">
								<UBadge size="sm" variant="outline"
									:color="(gameStore.availableCounts[storage.storerId] ?? 0) >= storage.selectedCount ? 'success' : 'error'"
									:avatar="{ src:gameStore.itemImgs[storage.storerId] }"
									:label="formatNumber(gameStore.availableCounts[storage.storerId] ?? 0)" />									
							</UTooltip>

							<div class="flex items-center gap-2 justify-end">

								<UButton :color="gameStore.canUnassignStorageStorer(storage, storage.selectedCount ?? 0) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-minus" size="xs"
									:disabled="gameStore.canUnassignStorageStorer(storage, storage.selectedCount ?? 0) !== 0"
									@click="gameStore.unassignStorageStorer(storage, storage.selectedCount ?? 0)" />

								<span v-if="storage.assignedCount > 0" class="min-w-6 text-center text-xs">{{ formatNumber(storage.assignedCount) }}</span>
								<span v-else class="min-w-6 text-center text-xs text-muted">{{ formatNumber(storage.assignedCount) }}</span>

								<UButton :color="gameStore.canAssignStorageStorer(storage, storage.selectedCount ?? 0) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-plus" size="xs"
									:disabled="gameStore.canAssignStorageStorer(storage, storage.selectedCount ?? 0) !== 0"
									@click="gameStore.assignStorageStorer(storage, storage.selectedCount ?? 0)" />

							</div>

						</div>
					</div>

				</div>
				
			</div>

			<div v-if="inputs && inputs.length > 0">

				<USeparator />

				<div class="p-3 space-y-2">

					<h3 class="text-xs italic text-muted">{{ $t('labels.inputs') }}</h3>

					<div v-for="link in inputs" :key="link.id" class="space-y-1">
						<div class="flex items-center gap-3">

							<div class="flex-1 flex items-center gap-1.5">
								<img :src="gameStore.itemImgs[link.sourceId]" class="size-5" />
								<span class="text-xs text-start truncate">{{ $t(gameStore.itemNames[link.sourceId] ?? '') }}</span>
								<span class="text-xs">({{ formatNumber(link.count) }})</span>
							</div>

							<UTooltip :text="$t(gameStore.itemNames[link.conveyorId] ?? '')">
								<UBadge size="sm" variant="outline"
									:color="(gameStore.availableCounts[link.conveyorId] ?? 0) >= link.selectedCount ? 'success' : 'error'"
									:avatar="{ src:gameStore.itemImgs[link.conveyorId] }"
									:label="formatNumber(gameStore.availableCounts[link.conveyorId] ?? 0)" />
							</UTooltip>

							<div class="flex items-center gap-2 justify-end">

								<UButton :color="gameStore.canUnassignLinkConveyor(link, link.selectedCount ?? 0) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-minus" size="xs"
									:disabled="gameStore.canUnassignLinkConveyor(link, link.selectedCount ?? 0) !== 0"
									@click="gameStore.unassignLinkConveyor(link, link.selectedCount ?? 0)" />

								<span v-if="link.assignedCount > 0" class="min-w-6 text-center text-xs">{{ formatNumber(link.assignedCount) }}</span>
								<span v-else class="min-w-6 text-center text-xs text-muted">{{ formatNumber(link.assignedCount) }}</span>

								<UButton :color="gameStore.canAssignLinkConveyor(link, link.selectedCount ?? 0) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-plus" size="xs"
									:disabled="gameStore.canAssignLinkConveyor(link, link.selectedCount ?? 0) !== 0"
									@click="gameStore.assignLinkConveyor(link, link.selectedCount ?? 0)" />

							</div>

						</div>
					</div>

				</div>

			</div>

			<div v-if="outputs && outputs.length > 0">

				<USeparator />

				<div class="p-3 space-y-2">

					<h3 class="text-xs italic text-muted">{{ $t('labels.outputs') }}</h3>

					<div v-for="link in outputs" :key="link.id" class="space-y-1">
						<div class="flex items-center gap-3">

							<div class="flex-1 flex items-center gap-1.5">
								<img :src="gameStore.itemImgs[link.destId]" class="size-5" />
								<span class="text-xs text-start truncate">{{ $t(gameStore.itemNames[link.destId] ?? '') }}</span>
							</div>

							<UTooltip :text="$t(gameStore.itemNames[link.conveyorId] ?? '')">
								<UBadge size="sm" variant="outline"
									:color="(gameStore.availableCounts[link.conveyorId] ?? 0) >= link.selectedCount ? 'success' : 'error'"
									:avatar="{ src:gameStore.itemImgs[link.conveyorId] }"
									:label="formatNumber(gameStore.availableCounts[link.conveyorId] ?? 0)" />
							</UTooltip>
							
							<div class="flex items-center gap-2 justify-end">

								<UButton :color="gameStore.canUnassignLinkConveyor(link, link.selectedCount ?? 0) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-minus" size="xs"
									:disabled="gameStore.canUnassignLinkConveyor(link, link.selectedCount ?? 0) !== 0"
									@click="gameStore.unassignLinkConveyor(link, link.selectedCount ?? 0)" />

								<span v-if="link.assignedCount > 0" class="min-w-6 text-center text-xs">{{ formatNumber(link.assignedCount) }}</span>
								<span v-else class="min-w-6 text-center text-xs text-muted">{{ formatNumber(link.assignedCount) }}</span>

								<UButton :color="gameStore.canAssignLinkConveyor(link, link.selectedCount ?? 0) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-plus" size="xs"
									:disabled="gameStore.canAssignLinkConveyor(link, link.selectedCount ?? 0) !== 0"
									@click="gameStore.assignLinkConveyor(link, link.selectedCount ?? 0)" />

							</div>

						</div>
					</div>

				</div>

			</div>

		</template>

	</UCollapsible>

</template>
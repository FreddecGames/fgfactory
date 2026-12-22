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

	const getProdAssignmentRate = (prod: (typeof gameStore.prods)[number]): number => {

		const output = prod.outputs.find(output => output.id === props.id)

		return (output?.count ?? 0) / prod.seconds * prod.selectedCount
	}

	const getLinkRate = (link: (typeof gameStore.links)[number]): number => {

		return link.conveyances.reduce((rate, conveyance) => {

			return rate + conveyance.capacity / conveyance.seconds * conveyance.assignedCount
		}, 0)
	}

</script>

<template>

	<UCollapsible class="ring ring-default rounded-md bg-neutral-900 flex flex-col w-full">

		<UButton variant="subtle" color="neutral" trailing-icon="i-lucide-chevron-down" class="ring-0 py-2 flex items-center gap-3">

			<div class="flex-1 flex items-center gap-1.5">
				<img :src="appPath(gameStore.itemImgs[item?.id ?? ''] ?? '')" class="size-5" />
				<span class="text-start truncate">{{ $t(gameStore.itemNames[item?.id ?? ''] ?? '') }}</span>
			</div>

			<UBadge variant="outline" :color="(gameStore.prodRates?.[item?.id ?? ''] ?? 0) > 0 ? 'success' : (gameStore.prodRates?.[item?.id ?? ''] ?? 0) < 0 ? 'error' : 'neutral'">
				<span :class="{ 'text-muted':gameStore.prodRates[item?.id ?? ''] === 0 }"><small v-if="(gameStore.prodRates?.[item?.id ?? ''] ?? 0) > 0">+</small>{{ gameStore.prodRates[item?.id ?? ''] }} <small>/s</small></span>
			</UBadge>

			<UBadge  variant="outline" :color="(item?.count ?? 0) >= (gameStore.maxCapacities?.[item?.id ?? ''] ?? 0) ? 'error' : 'neutral'">
				<span :class="{ 'text-muted':item?.count === 0 }">{{ item?.count }} / {{ gameStore.maxCapacities?.[item?.id ?? ''] ?? 0 }}</span>
			</UBadge>

		</UButton>

		<template #content>

			<div v-if="(prods && prods.length > 0) || (storages && storages.length > 0)">

				<USeparator />

				<div class="p-3 space-y-2">

					<div v-if="prods.length > 0" class="flex items-center gap-3">

						<div class="flex-1 flex items-center gap-1.5">
							<span class="text-xs text-start truncate">{{ $t('labels.prods') }}</span>
						</div>

						<UPopover :content="{ align: 'end' }" :ui="{ content: 'w-[calc(100vw-3rem)] max-w-[calc(100vw-3rem)]' }">

							<UButton variant="subtle" size="xs" trailing-icon="i-lucide-chevron-down"
								icon="i-lucide-factory" class="w-28 justify-between"
								:color="(gameStore.prodRates?.[item?.id ?? ''] ?? 0) > 0 ? 'success' : (gameStore.prodRates?.[item?.id ?? ''] ?? 0) < 0 ? 'error' : 'neutral'">
								<span :class="{ 'text-muted':gameStore.prodRates[item?.id ?? ''] === 0 }">
									<small v-if="(gameStore.prodRates?.[item?.id ?? ''] ?? 0) > 0">+</small>{{ gameStore.prodRates[item?.id ?? ''] }} <small>/s</small>
								</span>
							</UButton>

							<template #content>
								<UCard variant="subtle" :ui="{ body: 'p-3 sm:p-3' }">
									<div class="space-y-2">
										<div v-for="prod in prods" :key="prod.id" class="flex items-center gap-3">

											<div class="flex-1 min-w-0 flex items-center gap-1.5">
												<img :src="gameStore.itemImgs[prod.machineId]" class="size-5" />
												<span class="text-xs text-start truncate">{{ $t(gameStore.itemNames[prod.machineId] ?? '') }}</span>
											</div>

											<UBadge size="sm" variant="outline" color="neutral">
												+{{ getProdAssignmentRate(prod) }} <small>/s</small>
											</UBadge>

											<UTooltip :text="$t(gameStore.itemNames[prod.machineId] ?? '')">
												<UBadge size="sm" variant="outline"
													:color="(gameStore.availableCounts[prod.machineId] ?? 0) >= prod.selectedCount ? 'success' : 'neutral'"
													:class="{ 'text-muted':(gameStore.availableCounts[prod.machineId] ?? 0) < prod.selectedCount }"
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
								</UCard>
							</template>

						</UPopover>

					</div>

					<div v-if="storages.length > 0" class="flex items-center gap-3">

						<div class="flex-1 flex items-center gap-1.5">
							<span class="text-xs text-start truncate">{{ $t('labels.storages') }}</span>
						</div>

						<UPopover :content="{ align: 'end' }" :ui="{ content: 'w-[calc(100vw-3rem)] max-w-[calc(100vw-3rem)]' }">

							<UButton variant="subtle" size="xs" trailing-icon="i-lucide-chevron-down"
								icon="i-lucide-warehouse" class="w-28 justify-between"
								:color="(item?.count ?? 0) >= (gameStore.maxCapacities?.[item?.id ?? ''] ?? 0) ? 'error' : 'neutral'">
								<span>{{ gameStore.maxCapacities?.[item?.id ?? ''] ?? 0 }}</span>
							</UButton>

							<template #content>
								<UCard variant="subtle" :ui="{ body: 'p-3 sm:p-3' }">
									<div class="space-y-2">
										<div v-for="storage in storages" :key="storage.id" class="flex items-center gap-3">

											<div class="flex-1 flex items-center gap-1.5">
												<img :src="gameStore.itemImgs[storage.storerId]" class="size-5" />
												<span class="text-xs text-start truncate">{{ $t(gameStore.itemNames[storage.storerId] ?? '') }}</span>
											</div>

											<UBadge size="sm" variant="outline" color="neutral">
												+{{ formatNumber(storage.stock) }}
											</UBadge>

											<UTooltip :text="$t(gameStore.itemNames[storage.storerId] ?? '')">
												<UBadge size="sm" variant="outline"
													:color="(gameStore.availableCounts[storage.storerId] ?? 0) >= storage.selectedCount ? 'success' : 'neutral'"
													:class="{ 'text-muted':(gameStore.availableCounts[storage.storerId] ?? 0) < storage.selectedCount }"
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
								</UCard>
							</template>

						</UPopover>

					</div>

				</div>
				
			</div>

			<div v-if="inputs && inputs.length > 0">

				<USeparator />

				<div class="p-3 space-y-2">

					<h3 class="text-xs italic text-muted">{{ $t('labels.inputs') }}</h3>

					<div v-for="link in inputs" :key="link.id" class="flex items-center gap-3">

						<div class="flex-1 flex items-center gap-1.5">
							<img :src="gameStore.itemImgs[link.sourceId]" class="size-5" />
							<span class="text-xs text-start truncate">{{ $t(gameStore.itemNames[link.sourceId] ?? '') }}</span>
						</div>

						<span class="text-xs">{{ formatNumber(link.count) }}</span>

						<UPopover :content="{ align: 'end' }" :ui="{ content: 'w-[calc(100vw-3rem)] max-w-[calc(100vw-3rem)]' }">

							<UButton variant="subtle" size="xs" trailing-icon="i-lucide-chevron-down"
								icon="i-lucide-route" class="w-28 justify-between"
								color="neutral">
								<span :class="{ 'text-muted':getLinkRate(link) === 0 }">
									<small v-if="getLinkRate(link) > 0">+</small>{{ getLinkRate(link) }} <small>/s</small>
								</span>
							</UButton>

							<template #content>
								<UCard variant="subtle" :ui="{ body: 'p-3 sm:p-3' }">
									<div class="space-y-2">
										<div v-for="conveyance in link.conveyances" :key="`${link.id}_${conveyance.conveyorId}`" class="flex items-center gap-3">

											<div class="flex-1 flex items-center gap-1.5">
												<img :src="gameStore.itemImgs[conveyance.conveyorId]" class="size-5" />
												<span class="text-xs text-start truncate">{{ $t(gameStore.itemNames[conveyance.conveyorId] ?? '') }}</span>
											</div>

											<UTooltip :text="$t(gameStore.itemNames[conveyance.conveyorId] ?? '')">
												<UBadge size="sm" variant="outline"
													:color="(gameStore.availableCounts[conveyance.conveyorId] ?? 0) >= conveyance.selectedCount ? 'success' : 'neutral'"
													:class="{ 'text-muted':(gameStore.availableCounts[conveyance.conveyorId] ?? 0) < conveyance.selectedCount }"
													:label="formatNumber(gameStore.availableCounts[conveyance.conveyorId] ?? 0)" />
											</UTooltip>

											<div class="flex items-center gap-2 justify-end">

												<UButton :color="gameStore.canUnassignLinkConveyor(conveyance, conveyance.selectedCount ?? 0) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-minus" size="xs"
													:disabled="gameStore.canUnassignLinkConveyor(conveyance, conveyance.selectedCount ?? 0) !== 0"
													@click="gameStore.unassignLinkConveyor(conveyance, conveyance.selectedCount ?? 0)" />

												<span v-if="conveyance.assignedCount > 0" class="min-w-6 text-center text-xs">{{ formatNumber(conveyance.assignedCount) }}</span>
												<span v-else class="min-w-6 text-center text-xs text-muted">{{ formatNumber(conveyance.assignedCount) }}</span>

												<UButton :color="gameStore.canAssignLinkConveyor(conveyance, conveyance.selectedCount ?? 0) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-plus" size="xs"
													:disabled="gameStore.canAssignLinkConveyor(conveyance, conveyance.selectedCount ?? 0) !== 0"
													@click="gameStore.assignLinkConveyor(conveyance, conveyance.selectedCount ?? 0)" />

											</div>

										</div>
									</div>
								</UCard>
							</template>

						</UPopover>

					</div>

				</div>

			</div>

			<div v-if="outputs && outputs.length > 0">

				<USeparator />

				<div class="p-3 space-y-2">

					<h3 class="text-xs italic text-muted">{{ $t('labels.outputs') }}</h3>

					<div v-for="link in outputs" :key="link.id" class="flex items-center gap-3">

						<div class="flex-1 flex items-center gap-1.5">
							<img :src="gameStore.itemImgs[link.destId]" class="size-5" />
							<span class="text-xs text-start truncate">{{ $t(gameStore.itemNames[link.destId] ?? '') }}</span>
						</div>

						<UPopover :content="{ align: 'end' }" :ui="{ content: 'w-[calc(100vw-3rem)] max-w-[calc(100vw-3rem)]' }">

							<UButton variant="subtle" size="xs" trailing-icon="i-lucide-chevron-down"
								icon="i-lucide-route" class="w-28 justify-between"
								color="neutral">
								<span :class="{ 'text-muted':getLinkRate(link) === 0 }">
									<small v-if="getLinkRate(link) > 0">+</small>{{ getLinkRate(link) }} <small>/s</small>
								</span>
							</UButton>

							<template #content>
								<UCard variant="subtle" :ui="{ body: 'p-3 sm:p-3' }">
									<div class="space-y-2">
										<div v-for="conveyance in link.conveyances" :key="`${link.id}_${conveyance.conveyorId}`" class="flex items-center gap-3">

											<div class="flex-1 flex items-center gap-1.5">
												<img :src="gameStore.itemImgs[conveyance.conveyorId]" class="size-5" />
												<span class="text-xs text-start truncate">{{ $t(gameStore.itemNames[conveyance.conveyorId] ?? '') }}</span>
											</div>

											<UTooltip :text="$t(gameStore.itemNames[conveyance.conveyorId] ?? '')">
												<UBadge size="sm" variant="outline"
													:color="(gameStore.availableCounts[conveyance.conveyorId] ?? 0) >= conveyance.selectedCount ? 'success' : 'neutral'"
													:class="{ 'text-muted':(gameStore.availableCounts[conveyance.conveyorId] ?? 0) < conveyance.selectedCount }"
													:label="formatNumber(gameStore.availableCounts[conveyance.conveyorId] ?? 0)" />
											</UTooltip>

											<div class="flex items-center gap-2 justify-end">

												<UButton :color="gameStore.canUnassignLinkConveyor(conveyance, conveyance.selectedCount ?? 0) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-minus" size="xs"
													:disabled="gameStore.canUnassignLinkConveyor(conveyance, conveyance.selectedCount ?? 0) !== 0"
													@click="gameStore.unassignLinkConveyor(conveyance, conveyance.selectedCount ?? 0)" />

												<span v-if="conveyance.assignedCount > 0" class="min-w-6 text-center text-xs">{{ formatNumber(conveyance.assignedCount) }}</span>
												<span v-else class="min-w-6 text-center text-xs text-muted">{{ formatNumber(conveyance.assignedCount) }}</span>

												<UButton :color="gameStore.canAssignLinkConveyor(conveyance, conveyance.selectedCount ?? 0) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-plus" size="xs"
													:disabled="gameStore.canAssignLinkConveyor(conveyance, conveyance.selectedCount ?? 0) !== 0"
													@click="gameStore.assignLinkConveyor(conveyance, conveyance.selectedCount ?? 0)" />

											</div>

										</div>
									</div>
								</UCard>
							</template>

						</UPopover>

					</div>

				</div>

			</div>

		</template>

	</UCollapsible>

</template>
<script setup lang="ts">
	
	const { formatNumber } = useFormatNumber()
	const { formatTime } = useFormatTime()

	const appPath = useAppPath()
	const route = useRoute()

	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()	

	// Data

    const props = defineProps([ 'id' ])

	const item = computed(() => gameStore.itemMap[props.id])
	const open = ref(false)

	const prods = computed(() => {

		const results = []

		for (const prod of gameStore.prods) {

			if (!gameStore.unlockedProdIds.includes(prod.id)) continue

			for (const output of prod.outputs) {
				if (output.id === props.id)
					results.push(prod)
			}
		}

		return results
	})

	const prodGroups = computed(() => {

		const groups = new Map<string, (typeof gameStore.prods)[number][]>()

		for (const prod of prods.value) {

			const group = groups.get(prod.recipeId)

			if (group) group.push(prod)
			else groups.set(prod.recipeId, [prod])
		}

		return Array.from(groups, ([recipeId, prods]) => ({
			recipeId,
			recipe: gameStore.recipes.find(recipe => recipe.id === recipeId),
			prods,
		}))
	})

	const storages = computed(() => {

		const results = []

		for (const storage of gameStore.storages) {

			if (!gameStore.unlockedStorageIds.includes(storage.id)) continue

			if (storage.itemId === props.id)
				results.push(storage)
		}

		return results
	})

	const inputs = computed(() => {

		const results = []

		for (const link of gameStore.links) {

			if (!gameStore.unlockedLinkIds.includes(link.id)) continue

			if (link.destId !== props.id) continue

			const isUnlockedRecipeInput = prods.value.some(prod =>
				prod.inputs?.some(input => input.id === link.sourceId))

			if (isUnlockedRecipeInput)
				results.push(link)
		}

		return results
	})

	const outputs = computed(() => {

		const results = []

		for (const link of gameStore.links) {

			if (!gameStore.unlockedLinkIds.includes(link.id)) continue

			if (link.sourceId !== props.id) continue

			const isUnlockedRecipeOutput = gameStore.prods.some(prod =>
				gameStore.unlockedProdIds.includes(prod.id) &&
				prod.inputs?.some(input => input.id === link.sourceId) &&
				prod.outputs.some(output => output.id === link.destId))

			if (isUnlockedRecipeOutput)
				results.push(link)
		}

		return results
	})

	const getProdAssignmentRate = (prod: (typeof gameStore.prods)[number]): number => {

		const output = prod.outputs.find(output => output.id === props.id)

		return (output?.count ?? 0) / prod.seconds * prod.selectedCount
	}

	const getLinkRate = (link: (typeof gameStore.links)[number]): number => {

		return getUnlockedConveyances(link).reduce((rate, conveyance) => {

			return rate + conveyance.capacity / conveyance.seconds * conveyance.assignedCount
		}, 0)
	}

	const getUnlockedConveyances = (link: (typeof gameStore.links)[number]) => {

		return link.conveyances.filter(conveyance =>
			gameStore.unlockedItemIds.includes(conveyance.conveyorId))
	}

	const getItemLink = (id: string) => {

		const targetItem = gameStore.itemMap[id]

		return targetItem
			? { path: `/${targetItem.tab}`, hash: `#item-${id}` }
			: '/'
	}

	const waitForCollapsibleAnimations = async () => {

		await nextTick()

		const animations = Array.from(document.querySelectorAll<HTMLElement>(
			'[id^="item-"] [data-slot="content"]',
		)).flatMap(content => content.getAnimations())

		await Promise.all(animations.map(animation => animation.finished.catch(() => undefined)))

		await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
		await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
	}

	watch(() => route.hash, async hash => {

		open.value = hash === `#item-${props.id}`

		if (open.value && import.meta.client) {

			await waitForCollapsibleAnimations()

			document.getElementById(`item-${props.id}`)?.scrollIntoView({
				behavior: 'auto',
				block: 'start',
			})
		}
	}, { immediate: true })

</script>

<template>

	<UCollapsible :id="`item-${props.id}`" v-model:open="open" class="ring ring-accented rounded-md bg-neutral-900 flex flex-col w-full">

		<UButton variant="subtle" color="neutral" trailing-icon="i-lucide-chevron-down" class="ring-0 py-2 flex items-center gap-3">

			<div class="flex-1 flex items-center gap-1.5">
				<img :src="appPath(gameStore.itemImgs[item?.id ?? ''] ?? '')" class="size-5" />
				<span class="text-start truncate">{{ $t(gameStore.itemNames[item?.id ?? ''] ?? '') }}</span>
			</div>

			<UBadge variant="outline" :color="(gameStore.prodRates?.[item?.id ?? ''] ?? 0) > 0 ? 'success' : (gameStore.prodRates?.[item?.id ?? ''] ?? 0) < 0 ? 'error' : 'neutral'">
				<span :class="{ 'text-muted':gameStore.prodRates[item?.id ?? ''] === 0 }" class="text-nowrap"><small v-if="(gameStore.prodRates?.[item?.id ?? ''] ?? 0) > 0">+</small>{{ gameStore.prodRates[item?.id ?? ''] }} <small>/s</small></span>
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

						<UPopover :content="{ align: 'end' }" :ui="{ content: 'w-[calc(100vw-3rem)] max-w-[calc(100vw-3rem)] md:max-w-sm' }">

							<UButton variant="subtle" size="xs" trailing-icon="i-lucide-chevron-down"
								icon="i-lucide-factory" class="w-28 justify-between"
								:color="(gameStore.prodRates?.[item?.id ?? ''] ?? 0) > 0 ? 'success' : (gameStore.prodRates?.[item?.id ?? ''] ?? 0) < 0 ? 'error' : 'neutral'"
								:class="{ 'text-muted':gameStore.prodRates[item?.id ?? ''] === 0 }">
								<span><small v-if="(gameStore.prodRates?.[item?.id ?? ''] ?? 0) > 0" class="text-nowrap">+</small>{{ gameStore.prodRates[item?.id ?? ''] }} <small>/s</small></span>
							</UButton>

							<template #content>
								<div class="p-3 space-y-3">
									<div v-for="(group, index) in prodGroups" :key="group.recipeId" class="space-y-2">

										<USeparator v-if="index > 0" :ui="{ border:'border-muted' }" />

										<div v-if="group.recipe" class="flex items-center justify-end gap-3">

											<div class="flex items-center gap-3">

												<UTooltip v-if="group.recipe.inputs && group.recipe.inputs.length > 0" v-for="input in group.recipe.inputs" :key="input.id" :text="$t(gameStore.itemNames[input.id] ?? '')">
													<div class="flex items-center gap-1">
														<img :src="gameStore.itemImgs[input.id]" class="size-4" />
														<span class="text-xs text-muted">{{ formatNumber(input.count, 3) }}</span>
													</div>
												</UTooltip>

												<UIcon v-if="group.recipe.inputs && group.recipe.inputs.length > 0" name="i-lucide-move-right" class="text-muted text-xs" />

												<UTooltip v-for="output in group.recipe.outputs" :key="output.id" :text="$t(gameStore.itemNames[output.id] ?? '')">
													<div class="flex items-center gap-1">
														<img :src="gameStore.itemImgs[output.id]" class="size-4" />
														<span class="text-xs text-muted">{{ formatNumber(output.count, 3) }}</span>
													</div>
												</UTooltip>

											</div>

											<span class="text-muted text-xs">{{ formatTime(group.recipe.seconds) }}</span>

										</div>

										<div v-for="prod in group.prods" :key="`${prod.id}_${prod.machineId}`" class="flex items-center gap-3">

											<div class="flex-1 min-w-0 flex items-center gap-1.5">
												<img :src="gameStore.itemImgs[prod.machineId]" class="size-5" />
												<span class="text-xs text-start truncate">{{ $t(gameStore.itemNames[prod.machineId] ?? '') }}</span>
												<span class="text-muted text-xs text-nowrap">+{{ formatNumber(getProdAssignmentRate(prod), 3) }} <small>/s</small></span>
											</div>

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
								</div>
							</template>

						</UPopover>

					</div>

					<div v-if="storages.length > 0" class="flex items-center gap-3">

						<div class="flex-1 flex items-center gap-1.5">
							<span class="text-xs text-start truncate">{{ $t('labels.storages') }}</span>
						</div>

						<UPopover :content="{ align: 'end' }" :ui="{ content: 'w-[calc(100vw-3rem)] max-w-[calc(100vw-3rem)] md:max-w-sm' }">

							<UButton variant="subtle" size="xs" trailing-icon="i-lucide-chevron-down"
								icon="i-lucide-warehouse" class="w-28 justify-between"
								:color="(item?.count ?? 0) >= (gameStore.maxCapacities?.[item?.id ?? ''] ?? 0) ? 'error' : 'neutral'">
								<span>{{ gameStore.maxCapacities?.[item?.id ?? ''] ?? 0 }}</span>
							</UButton>

							<template #content>
								<div class="p-3 space-y-2">
									<div v-for="storage in storages" :key="storage.id" class="flex items-center gap-3">

										<div class="flex-1 flex items-center gap-1.5">
											<img :src="gameStore.itemImgs[storage.storerId]" class="size-5" />
											<span class="text-xs text-start truncate">{{ $t(gameStore.itemNames[storage.storerId] ?? '') }}</span>
											<span class="text-muted text-xs text-nowrap">+{{ formatNumber(storage.stock) }}</span>
										</div>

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
							</template>

						</UPopover>

					</div>

				</div>
				
			</div>

			<div v-if="inputs && inputs.length > 0">

				<USeparator />

				<div class="p-3 space-y-2">

					<h3 class="flex items-center gap-1.5 text-xs italic text-muted">
						{{ $t('labels.inputs') }}
						<UIcon name="i-lucide-move-right" />
						<img :src="gameStore.itemImgs[item?.id ?? '']" class="size-4" />
					</h3>

					<div v-for="link in inputs" :key="link.id" class="flex items-center gap-3">

						<NuxtLink :to="getItemLink(link.sourceId)" class="flex-1 flex items-center gap-1.5">
							<img :src="gameStore.itemImgs[link.sourceId]" class="size-5" />
							<span class="text-xs text-start truncate">{{ $t(gameStore.itemNames[link.sourceId] ?? '') }}</span>
						</NuxtLink>

						<span class="text-xs" :class="{ 'text-muted':link.count == 0 }">{{ formatNumber(link.count) }}</span>

						<UPopover :content="{ align: 'end' }" :ui="{ content: 'w-[calc(100vw-3rem)] max-w-[calc(100vw-3rem)] md:max-w-sm' }">

							<UButton variant="subtle" size="xs" trailing-icon="i-lucide-chevron-down"
								icon="i-lucide-route" class="w-28 justify-between"
								color="neutral"
								:class="{ 'text-muted':getLinkRate(link) === 0 }">
								<span><small v-if="getLinkRate(link) > 0" class="text-nowrap">+</small>{{ getLinkRate(link) }} <small>/s</small></span>
							</UButton>

							<template #content>
								<div class="p-3 space-y-2">
									<div v-for="conveyance in getUnlockedConveyances(link)" :key="`${link.id}_${conveyance.conveyorId}`" class="flex items-center gap-3">

										<div class="flex-1 flex items-center gap-1.5">
											<img :src="gameStore.itemImgs[conveyance.conveyorId]" class="size-5" />
											<span class="text-xs text-start truncate">{{ $t(gameStore.itemNames[conveyance.conveyorId] ?? '') }}</span>
											<span class="text-muted text-xs text-nowrap">+{{ formatNumber(conveyance.capacity / conveyance.seconds, 3) }} <small>/s</small></span>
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
							</template>

						</UPopover>

					</div>

				</div>

			</div>

			<div v-if="outputs && outputs.length > 0">

				<USeparator />

				<div class="p-3 space-y-2">

					<h3 class="flex items-center gap-1.5 text-xs italic text-muted">
						{{ $t('labels.outputs') }}
						<img :src="gameStore.itemImgs[item?.id ?? '']" class="size-4" />
						<UIcon name="i-lucide-move-right" />
					</h3>

					<div v-for="link in outputs" :key="link.id" class="flex items-center gap-3">

						<NuxtLink :to="getItemLink(link.destId)" class="flex-1 flex items-center gap-1.5">
							<img :src="gameStore.itemImgs[link.destId]" class="size-5" />
							<span class="text-xs text-start truncate">{{ $t(gameStore.itemNames[link.destId] ?? '') }}</span>
						</NuxtLink>

						<UPopover :content="{ align: 'end' }" :ui="{ content: 'w-[calc(100vw-3rem)] max-w-[calc(100vw-3rem)] md:max-w-sm' }">

							<UButton variant="subtle" size="xs" trailing-icon="i-lucide-chevron-down"
								icon="i-lucide-route" class="w-28 justify-between"
								color="neutral"
								:class="{ 'text-muted':getLinkRate(link) === 0 }">
								<span><small v-if="getLinkRate(link) > 0" class="text-nowrap">+</small>{{ getLinkRate(link) }} <small>/s</small></span>
							</UButton>

							<template #content>
								<div class="p-3 space-y-2">
									<div v-for="conveyance in getUnlockedConveyances(link)" :key="`${link.id}_${conveyance.conveyorId}`" class="flex items-center gap-3">

										<div class="flex-1 flex items-center gap-1.5">
											<img :src="gameStore.itemImgs[conveyance.conveyorId]" class="size-5" />
											<span class="text-xs text-start truncate">{{ $t(gameStore.itemNames[conveyance.conveyorId] ?? '') }}</span>
											<span class="text-muted text-xs text-nowrap">+{{ formatNumber(conveyance.capacity / conveyance.seconds, 3) }} <small>/s</small></span>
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
							</template>

						</UPopover>

					</div>

				</div>

			</div>

		</template>

	</UCollapsible>

</template>
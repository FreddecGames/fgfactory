<script setup lang="ts">
	
	const { formatNumber } = useFormatNumber()

	const appPath = useAppPath()

	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()	

	// Data

    const props = defineProps([ 'id' ])

	const item = computed(() => gameStore.itemMap[props.id])

	const assignments = computed(() => {

		const results = []

		for (const link of gameStore.links) {
			
			if (!gameStore.unlockedLinkIds.includes(link.id)) continue

			for (const conveyance of link.conveyances) {
				if (conveyance.conveyorId === props.id) {
					results.push({
						id: `${link.id}_${conveyance.conveyorId}`,
						link,
						conveyance,
					})
				}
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

			<UBadge v-if="(gameStore.availableCounts[item?.id ?? ''] ?? 0) > 0" variant="outline" color="success">{{ formatNumber(gameStore.availableCounts[item?.id ?? ''] ?? 0) }}</UBadge>
			<UBadge v-else-if="(gameStore.availableCounts[item?.id ?? ''] ?? 0) === 0"  variant="outline" color="neutral" class="text-muted">{{ formatNumber(gameStore.availableCounts[item?.id ?? ''] ?? 0) }}</UBadge>

			<UBadge variant="outline" color="neutral">
				<span :class="{ 'text-muted':item?.count === 0 }">{{ item?.count }}</span>
			</UBadge>			

		</UButton>

		<template #content>

			<BlockManuals :id="item?.id" />

			<div v-if="assignments && assignments.length > 0">

				<USeparator />

				<div class="p-3 space-y-2">

					<h3 class="text-xs italic text-muted">{{ $t('labels.assignments') }}</h3>

					<div v-for="assignment in assignments" :key="assignment.id" class="space-y-1">
						<div class="flex items-center gap-3">

							<div class="flex-1 flex items-center gap-2">
								<img :src="gameStore.itemImgs[assignment.link.sourceId]" class="size-5" />
								<UIcon name="i-lucide-move-right" class="text-xs text-muted" />
								<img :src="gameStore.itemImgs[assignment.link.destId]" class="size-5" />
							</div>

							<div class="flex items-center gap-2 justify-end">

								<UButton :color="gameStore.canUnassignLinkConveyor(assignment.conveyance, assignment.conveyance.selectedCount ?? 0) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-minus" size="xs"
									:disabled="gameStore.canUnassignLinkConveyor(assignment.conveyance, assignment.conveyance.selectedCount ?? 0) !== 0"
									@click="gameStore.unassignLinkConveyor(assignment.conveyance, assignment.conveyance.selectedCount ?? 0)" />

								<span v-if="assignment.conveyance.assignedCount > 0" class="min-w-6 text-center text-xs">{{ formatNumber(assignment.conveyance.assignedCount) }}</span>
								<span v-else class="min-w-6 text-center text-xs text-muted">{{ formatNumber(assignment.conveyance.assignedCount) }}</span>

								<UButton :color="gameStore.canAssignLinkConveyor(assignment.conveyance, assignment.conveyance.selectedCount ?? 0) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-plus" size="xs"
									:disabled="gameStore.canAssignLinkConveyor(assignment.conveyance, assignment.conveyance.selectedCount ?? 0) !== 0"
									@click="gameStore.assignLinkConveyor(assignment.conveyance, assignment.conveyance.selectedCount ?? 0)" />

							</div>

						</div>
					</div>

				</div>

			</div>

		</template>

	</UCollapsible>

</template>
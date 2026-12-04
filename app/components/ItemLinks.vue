<script setup lang="ts">
	
	import { computed } from 'vue'
	
	const { formatNumber } = useFormatNumber()

	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()

	const props = defineProps<{
		itemId: string
	}>()

	const links = computed(() => {

		const results = []

		for (const link of gameStore.links) {

			if (!gameStore.unlockedLinkIds.includes(link.id)) continue

			if (link.sourceId === props.itemId)
				results.push(link)
		}

		return results
	})

	function getLinkProgress(link: any): number {

		const totalDuration = link.seconds * link.processCount
		if (!link.isProcessing || totalDuration <= 0) return 0

		return Math.min(100, Math.max(0, ((totalDuration - link.remainingSeconds) / totalDuration) * 100))
	}

	function getProdInput(link: any): number {
		
		const prod = gameStore.prods.find(p => p.id === link.prodId)
		if (!prod) return 0

		const input = prod.inputs.find(i => i.id === props.itemId)
		if (!input) return 0

		return input.count * prod.assignedCount / prod.seconds
	}

</script>

<template>

	<div v-if="links && links.length > 0" class="space-y-2">

		<div class="flex items-center justify-between gap-2">

			<h3 class="text-md font-semibold text-muted">{{ $t('item.links') }}</h3>

			<div class="flex items-center gap-1">					
				<UButton v-for="count in gameStore.selectedItem.linkCounts" size="xs"
					:variant="gameStore.selectedItem.linkSelectedCount == count ? 'subtle' : 'soft'"
					:color="gameStore.selectedItem.linkSelectedCount == count ? 'primary' : 'neutral'"
					@click="gameStore.selectedItem.linkSelectedCount = count">
					<span class="text-[10px]">x{{ count }}</span>
				</UButton>
			</div>

		</div>

		<div v-for="link in links" :key="link.id" class="ring ring-default rounded-md bg-neutral-900 py-3 px-3 space-y-2">

			<div class="grid grid-cols-2 gap-2">

				<UButton color="neutral" variant="soft" size="sm" block
					@click="gameStore.selectItem(link.destId)"
					class="flex items-center gap-2">
					<img :src="gameStore.itemImgs[link.destId]" class="size-3" />
					<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[link.destId]) }}</span>
					<span>
						
						<span v-if="link.assignedCount <= 0" class="text-muted">{{ formatNumber(link.capacity * link.assignedCount) }}</span>
						<span v-else-if="link.capacity * link.assignedCount > getProdInput(link)" class="text-success">{{ formatNumber(link.capacity * link.assignedCount) }}</span>
						<span v-else class="text-warning">{{ formatNumber(link.capacity * link.assignedCount) }}</span>

						<span class="text-muted"> | </span>
						<span>{{ formatNumber(getProdInput(link)) }}</span>
						<span class="text-muted"> /s</span>

					</span>
				</UButton>

				<div class="flex items-center gap-2 justify-end">

					<UButton color="neutral" variant="soft" size="sm" block
						@click="gameStore.selectItem(link.conveyorId)"
						class="flex items-center gap-2">
						<img :src="gameStore.itemImgs[link.conveyorId]" class="size-3" />
						<UBadge v-if="gameStore.availableCounts[link.conveyorId] >= gameStore.selectedItem.linkSelectedCount" variant="subtle" color="success" size="xs">{{ formatNumber(gameStore.availableCounts[link.conveyorId]) }}</UBadge>
						<UBadge v-else variant="subtle" color="error" size="xs">{{ formatNumber(gameStore.availableCounts[link.conveyorId]) }}</UBadge>
					</UButton>
					
					<UButton :color="gameStore.canUnassignLinkConveyor(link, gameStore.selectedItem.linkSelectedCount) === 0 ? 'error' : 'neutral'" variant="subtle" icon="i-lucide-minus" size="xs"
						:disabled="gameStore.canUnassignLinkConveyor(link, gameStore.selectedItem.linkSelectedCount) !== 0"
						@click="gameStore.unassignLinkConveyor(link, gameStore.selectedItem.linkSelectedCount)" />

					<span v-if="link.assignedCount > 0" class="min-w-10 text-center text-xs">{{ formatNumber(link.assignedCount) }}</span>
					<span v-else class="min-w-10 text-center text-xs text-muted">{{ formatNumber(link.assignedCount) }}</span>

					<UButton :color="gameStore.canAssignLinkConveyor(link, gameStore.selectedItem.linkSelectedCount) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-plus" size="xs"
						:disabled="gameStore.canAssignLinkConveyor(link, gameStore.selectedItem.linkSelectedCount) !== 0"
						@click="gameStore.assignLinkConveyor(link, gameStore.selectedItem.linkSelectedCount)" />

				</div>

			</div>

			<div class="flex-1 flex flex-col items-end gap-1">

				<div class="w-full flex justify-end gap-2">

					<div class="flex-1 text-xs">
						<span v-if="link.assignedCount <= 0" class="text-muted italic">Stopped &middot; No conveyor assigned</span>
						<span v-else-if="gameStore.itemMap[link.sourceId].count < link.capacity" class="text-error italic">Stopped &middot; Not enough source stock</span>
						<span v-else-if="link.count >= link.max" class="text-error italic">Stopped &middot; Destination is full</span>
						<span v-else-if="link.processCount > 0 && link.processCount < link.assignedCount" class="text-warning italic">Running &middot; Not at 100%</span>
						<span v-else-if="link.processCount >= link.assignedCount" class="text-success italic">Running &middot; At 100%</span>
					</div>

					<span v-if="link.isProcessing" class="text-end text-xs text-primary">{{ formatTime(link.remainingSeconds) }}</span>
					<span v-else class="text-end text-xs text-muted">{{ formatTime(link.seconds) }}</span>

				</div>

				<UProgress :model-value="getLinkProgress(link)" size="sm" color="primary" class="flex-1" />

			</div>

		</div>

	</div>

</template>

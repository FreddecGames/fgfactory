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

</script>

<template>

	<div v-if="links && links.length > 0" class="space-y-2">

		<div class="flex items-center justify-between gap-2">

			<h3 class="text-xs uppercase font-semibold text-muted">{{ $t('item.links') }}</h3>

			<div class="flex items-center gap-1">					
				<UButton v-for="count in gameStore.selectedItem.linkCounts" size="xs"
					:variant="gameStore.selectedItem.linkSelectedCount == count ? 'subtle' : 'soft'"
					:color="gameStore.selectedItem.linkSelectedCount == count ? 'primary' : 'neutral'"
					@click="gameStore.selectedItem.linkSelectedCount = count">
					<span class="text-[10px]">x{{ count }}</span>
				</UButton>
			</div>

		</div>

		<div v-for="link in links" :key="link.id" class="ring ring-default rounded-md bg-neutral-900 p-2 space-y-2">

			<div class="grid grid-cols-2 gap-2">

				<UButton color="neutral" variant="soft" size="sm" block
					@click="gameStore.selectItem(link.conveyorId)"
					class="flex items-center gap-2">
					<img :src="gameStore.itemImgs[link.conveyorId]" class="size-3" />
					<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[link.conveyorId]) }}</span>
					<UBadge v-if="gameStore.availableCounts[link.conveyorId] >= gameStore.selectedItem.linkSelectedCount" variant="subtle" color="success" size="xs">{{ formatNumber(gameStore.availableCounts[link.conveyorId]) }}</UBadge>
					<UBadge v-else variant="subtle" color="error" size="xs">{{ formatNumber(gameStore.availableCounts[link.conveyorId]) }}</UBadge>
				</UButton>

				<div class="flex items-center gap-2 justify-end">
					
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

			<USeparator />

			<div class="grid grid-cols-2 gap-2">

				<div class="space-y-2">

					<h4 class="text-xs font-semibold text-neutral-400">{{ $t('item.linkInput') }}</h4>
					<div class="space-y-1">

						<UButton color="neutral" variant="soft" size="sm" block
							@click="gameStore.selectItem(link.sourceId)"
							class="flex items-center gap-2">
							<img :src="gameStore.itemImgs[link.sourceId]" class="size-3" />
							<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[link.sourceId]) }}</span>
							<span>
								<span :class="gameStore.itemMap[link.sourceId].count >= link.capacity * link.assignedCount ? 'text-success' : 'text-error'">{{ formatNumber(gameStore.itemMap[link.sourceId].count) }}</span>
								<span class="text-muted"> | </span>
								<span :class="link.assignedCount <= 0 ? 'text-muted' : ''">{{ formatNumber(link.capacity * link.assignedCount) }}</span>
							</span>
						</UButton>

					</div>

				</div>

				<div class="space-y-2">

					<h4 class="text-xs font-semibold text-neutral-400">{{ $t('item.linkOutput') }}</h4>
					<div class="space-y-1">

						<UButton color="neutral" variant="soft" size="sm" block
							@click="gameStore.selectItem(link.destId)"
							class="flex items-center gap-2">

							<span class="flex-1 flex items-center gap-2">
								<img :src="gameStore.itemImgs[link.destId]" class="size-3" />
								<UBadge size="xs" variant="subtle" color="neutral">+{{ formatNumber(link.capacity * link.assignedCount) }}</UBadge>
							</span>

							<span>
								<span v-if="link.count >= link.max" class="text-error font-semibold">{{ formatNumber(link.count) }}</span>
								<span v-else-if="link.count > 0" class="text-white font-semibold">{{ formatNumber(link.count) }}</span>
								<span v-else-if="link.count < 0" class="text-error font-semibold">{{ formatNumber(link.count) }}</span>
								<span v-else class="text-muted font-semibold">{{ formatNumber(link.count) }}</span>
								<span class="text-muted font-semibold"> / {{ formatNumber(link.max) }}</span>
							</span>

						</UButton>

					</div>

				</div>

			</div>

			<div class="flex-1 flex flex-col items-end gap-1">

				<div class="w-full flex justify-end gap-2">
					<span v-if="link.isProcessing" class="text-end text-xs text-primary">{{ formatTime(link.remainingSeconds) }}</span>
					<span v-else class="text-end text-xs text-muted">{{ formatTime(link.seconds * link.assignedCount) }}</span>
				</div>

				<UProgress :model-value="getLinkProgress(link)" size="sm" color="primary" class="flex-1" />

			</div>

		</div>

	</div>

</template>

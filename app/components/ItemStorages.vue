<script setup lang="ts">
	
	import { computed } from 'vue'
	
	const { formatNumber } = useFormatNumber()

	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()

	const props = defineProps<{
		itemId: string
	}>()

	const storages = computed(() => {

		const results = []

		for (const storage of gameStore.storages) {

			if (!gameStore.unlockedStorageIds.includes(storage.id)) continue

			if (storage.itemId === props.itemId)
				results.push(storage)
		}

		return results
	})

</script>

<template>

	<div v-if="storages && storages.length > 0" class="space-y-2">

		<div class="flex items-center justify-between gap-2">

			<h3 class="text-xs uppercase font-semibold text-muted">{{ $t('item.storages') }}</h3>

			<div class="flex items-center gap-1">					
				<UButton v-for="count in gameStore.selectedItem.storageCounts" size="xs"
					:variant="gameStore.selectedItem.storageSelectedCount == count ? 'subtle' : 'soft'"
					:color="gameStore.selectedItem.storageSelectedCount == count ? 'primary' : 'neutral'"
					@click="gameStore.selectedItem.storageSelectedCount = count">
					<span class="text-[10px]">x{{ count }}</span>
				</UButton>
			</div>

		</div>

		<div v-for="storage in storages" :key="storage.id" class="ring ring-default rounded-md bg-neutral-900 p-2 space-y-2">

			<div class="grid grid-cols-2 gap-2">

				<UButton color="neutral" variant="soft" size="sm" block
					@click="gameStore.selectItem(storage.storerId)"
					class="flex items-center gap-2">
					<img :src="gameStore.itemImgs[storage.storerId]" class="size-3" />
					<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[storage.storerId]) }}</span>
					<UBadge v-if="gameStore.availableCounts[storage.storerId] >= gameStore.selectedItem.storageSelectedCount" variant="subtle" color="success" size="xs">{{ formatNumber(gameStore.availableCounts[storage.storerId]) }}</UBadge>
					<UBadge v-else variant="subtle" color="error" size="xs">{{ formatNumber(gameStore.availableCounts[storage.storerId]) }}</UBadge>
				</UButton>

				<div class="flex items-center gap-2 justify-end">
					
					<UButton :color="gameStore.canUnassignStorageStorer(storage, gameStore.selectedItem.storageSelectedCount) === 0 ? 'error' : 'neutral'" variant="subtle" icon="i-lucide-minus" size="xs"
						:disabled="gameStore.canUnassignStorageStorer(storage, gameStore.selectedItem.storageSelectedCount) !== 0"
						@click="gameStore.unassignStorageStorer(storage, gameStore.selectedItem.storageSelectedCount)" />

					<span v-if="storage.assignedCount > 0" class="min-w-10 text-center text-xs">{{ formatNumber(storage.assignedCount) }}</span>
					<span v-else class="min-w-10 text-center text-xs text-muted">{{ formatNumber(storage.assignedCount) }}</span>

					<UButton :color="gameStore.canAssignStorageStorer(storage, gameStore.selectedItem.storageSelectedCount) === 0 ? 'primary' : 'neutral'" variant="subtle" icon="i-lucide-plus" size="xs"
						:disabled="gameStore.canAssignStorageStorer(storage, gameStore.selectedItem.storageSelectedCount) !== 0"
						@click="gameStore.assignStorageStorer(storage, gameStore.selectedItem.storageSelectedCount)" />

				</div>

			</div>

			<div class="flex items-center gap-2">
				<span class="text-xs text-muted">{{ $t('item.storageCapacity') }}</span>
				<span class="text-xs text-success">+{{ gameStore.selectedItem.storageSelectedCount * gameStore.itemMap[gameStore.selectedItem.id].stack * storage.slots }}</span>
			</div>

		</div>

	</div>

</template>
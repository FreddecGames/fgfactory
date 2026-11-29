<script setup lang="ts">
	
	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()

</script>

<template>

	<section class="flex items-center gap-2">
		<img :src="gameStore.selectedItem.img" :alt="$t(gameStore.selectedItem.name)" class="size-5 object-contain" />
		<h3 class="text-md font-bold text-white">{{ $t(gameStore.selectedItem.name) }}</h3>
	</section>

	<div v-if="gameStore.selectedItem.type === 'mission'" class="space-y-6">

		<!-- Mission Description -->
		<div class="rounded-md bg-neutral-900 p-2">
			<span class="text-xs text-muted">{{ $t('desc.' + gameStore.selectedItem.id) }}</span>
		</div>

		<!-- Mission Objectives -->
		<div v-if="gameStore.selectedItem.count < 1" class="rounded-md bg-neutral-800 p-2 space-y-1">

			<h4 class="text-xs font-semibold text-neutral-400">{{ $t('mission.objectives') }}</h4>

			<div class="grid grid-cols-2 gap-2">

				<div class="flex flex-col gap-1 justify-end">
					<div v-if="!gameStore.selectedItem.costs" class="py-1.5 text-xs italic text-muted">{{ $t('mission.noObjective') }}</div>
					<UButton v-for="cost in gameStore.selectedItem.costs" :key="cost.id"
						color="neutral" variant="soft" size="sm">
						<div class="">

						</div>
					</UButton>
				</div>

				<div class="flex flex-col gap-1 justify-end">
					<UButton color="primary" variant="soft" icon="i-lucide-award" size="sm" block
						:label="$t('mission.complete')"
						:disabled="gameStore.canCompleteMission(gameStore.selectedItem) !== 0"
						@click="gameStore.completeMission(gameStore.selectedItem)" />
				</div>

			</div>

		</div>
		<UButton v-else color="success" variant="subtle" size="sm" block
			icon="i-lucide-award" :disabled="true"
			:label="$t('mission.completed')" />

	</div>
	<div v-else-if="gameStore.selectedItem.type === 'item'" class="space-y-6">



	</div>
	<div v-else-if="gameStore.selectedItem.type === 'machine' || gameStore.selectedItem.type === 'storer'" class="space-y-6">



	</div>

</template>
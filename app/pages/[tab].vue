<script setup lang="ts">

	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()

	const groupedItems = computed(() => {

		return gameStore.items
			.filter((item: any) => item.tab === gameStore.selectedTab)
			.reduce((groups: Record<string, any[]>, item: any) => {

			const group = item.group

			const groupItems = groups[group] || (groups[group] = [])
			groupItems.push(item)

			return groups
		}, {})
	})

</script>

<template>

	<div v-for="(items, group) in groupedItems" :key="group" class="space-y-2">

		<h4 class="text-[10px] uppercase font-bold text-neutral-400">{{ $t('groups.' + group) }}</h4>

		<div class="grid grid-cols-1 md:grid-cols-2 gap-2">
			<div v-for="item in items" :key="item.id">
				<CardMission v-if="item.type === 'mission'" :id="item.id" />
				<CardItem v-else-if="item.type === 'item'" :id="item.id" />
				<CardMachine v-else-if="item.type === 'machine'" :id="item.id" />
				<CardConveyor v-else-if="item.type === 'conveyor'" :id="item.id" />
				<CardStorer v-else-if="item.type === 'storer'" :id="item.id" />
			</div>
		</div>

	</div>

</template>

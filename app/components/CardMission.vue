<script setup lang="ts">
	
	const { formatNumber } = useFormatNumber()

	const appPath = useAppPath()

	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()	

	// Data

    const props = defineProps([ 'id' ])

	const item = computed(() => gameStore.itemMap[props.id])

</script>

<template>

	<UCollapsible class="ring ring-accented rounded-md bg-neutral-900 flex flex-col w-full">

		<UButton variant="ghost" color="neutral" trailing-icon="i-lucide-chevron-down" class="p-3 flex items-center gap-3">
			<img :src="appPath(gameStore.itemImgs[item?.id ?? ''] ?? '')" class="size-4" />
			<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[item?.id ?? ''] ?? '') }}</span>
		</UButton>

		<template #content>

			<USeparator />

			<div class="p-3 space-y-3">

				

			</div>

		</template>

	</UCollapsible>

</template>
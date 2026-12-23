<script setup lang="ts">
	
	const { formatNumber } = useFormatNumber()

	const appPath = useAppPath()

	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()	

	// Data

    const props = defineProps([ 'id' ])

	const item = computed(() => gameStore.itemMap[props.id])

	const manuals = computed(() => {

		const results = []

		for (const manual of gameStore.manuals) {
			for (const output of manual.outputs) {
				if (output.id === props.id)
					results.push(manual)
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

		</UButton>

		<template #content>

			<div class="p-3">
				<span class="text-xs text-muted italic">{{ $t('desc.' + (item?.id ?? '')) }}</span>
			</div>

			<div v-if="manuals && manuals.length > 0">

				<USeparator />

			</div>

		</template>

	</UCollapsible>

</template>
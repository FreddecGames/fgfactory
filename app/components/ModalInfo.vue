<script setup lang="ts">

	import { useGameStore } from '~/stores/game'

	const gameStore = useGameStore()

</script>

<template>

	<UModal scrollable :ui="{ content: 'w-[calc(100vw-1.5rem)] min-w-0', body: 'min-w-0' }">
		
		<!-- Modal Header -->
		<template #header>

			<div class="flex items-center gap-3">
				<UIcon name="i-lucide-info" class="text-error size-5" />
				<h3 class="text-lg font-bold text-white">{{ $t('info.title') }}</h3>
			</div>

			<UButton color="neutral" variant="ghost" icon="i-lucide-x"
				@click="gameStore.isInfoModalOpen = false" />

		</template>

		<!-- Modal Body -->
		<template #body>

			<UAlert variant="subtle" color="error" class="text-center" icon="i-lucide-triangle-exclamation-point"
				:description="$t('info.warning')" />
			
			<div class="space-y-2">

				<div class="text-muted text-xs text-center">
					{{ $t('info.description') }}
				</div>

				<div class="flex items-center gap-2 justify-center">

					<form action="https://www.paypal.com/cgi-bin/webscr" method="post" target="_blank">
						<input type="hidden" name="cmd" value="_s-xclick">
						<input type="hidden" name="hosted_button_id" value="7XYD7SJFKQ8M4">
						<UButton type="submit" variant="subtle" color="neutral" size="sm" class="w-20"
							label="PayPal"
							:avatar="{ src: '/fgfactory/paypal.png' }" />
					</form>
					
					<UButton to="https://ko-fi.com/freddecgames" target="_blank" variant="subtle" color="neutral" size="sm" class="w-20"
						label="Ko-fi"
						:avatar="{ src: '/fgfactory/kofi.png' }" />
				
					<UButton to="https://www.patreon.com/bePatron?u=61283131" target="_blank" variant="subtle" color="neutral" size="sm" class="w-20"
						label="Patreon"
						:avatar="{ src: '/fgfactory/patreon.png' }" />

				</div>

			</div>

			<div class="space-y-2">

				<div class="text-muted text-xs text-center">
					{{ $t('info.discord') }}
				</div>

				<div class="flex items-center gap-2 justify-center">
				
					<UButton to="https://discord.gg/cpNgNDfVPM" target="_blank" variant="subtle" color="neutral" size="sm"
						label="Discord"
						:avatar="{ src: '/fgfactory/discord.png' }" />

				</div>

			</div>

		</template>

	</UModal>

</template>
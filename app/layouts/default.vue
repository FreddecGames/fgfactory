<script setup lang="ts">

	import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
	
	const { formatNumber } = useFormatNumber()

	import { GAME_TICK_SECONDS, useGameStore } from '~/stores/game'

	const gameStore = useGameStore()

	// Game tick

	const fixedTickSeconds = GAME_TICK_SECONDS

	let lastTimestamp = 0
	let tickAccumulator = 0
	let animationFrameId: number | null = null

	const scheduleNextTick = () => {

		if (animationFrameId !== null || document.hidden || gameStore.isPaused || gameStore.isOfflineProgressing)
			return

		animationFrameId = requestAnimationFrame(runGameLoop)
	}

	const runGameLoop = (timestamp: number) => {

		animationFrameId = null

		if (document.hidden || gameStore.isPaused) {

			lastTimestamp = 0
			tickAccumulator = 0
			
			return
		}

		if (!lastTimestamp) lastTimestamp = timestamp

		let deltaSeconds = (timestamp - lastTimestamp) / 1000
		lastTimestamp = timestamp

		tickAccumulator += deltaSeconds

		while (tickAccumulator >= fixedTickSeconds) {

			gameStore.processGameTick(fixedTickSeconds)
			tickAccumulator -= fixedTickSeconds
		}

		scheduleNextTick()
	}

	watch(() => gameStore.isPaused, (isPaused) => {

		if (!isPaused && animationFrameId === null) {

			lastTimestamp = 0
			tickAccumulator = 0
			
			scheduleNextTick()
		}
	})
	
    watch(() => gameStore.hasWon, (newHasWon) => {

        if (hasLoadedGame && newHasWon) {

			gameStore.isInfoModalOpen = false
			gameStore.isOptionsModalOpen = false
			gameStore.isScenariosModalOpen = false

			gameStore.isVictoryModalOpen = true
		}
    })

	// Translations

	const { locale, getLocaleMessage, setLocaleMessage } = useI18n()

	type LocaleMessages = Record<string, unknown>

	const baseLocaleMessages = new Map<string, LocaleMessages>()

	let isScenarioLocalizationReady = false
	let scenarioLocaleRequestId = 0

	const mergeLocaleMessages = (base: LocaleMessages, scenario: LocaleMessages): LocaleMessages => {

		const merged = { ...base }

		for (const [key, scenarioValue] of Object.entries(scenario)) {

			const baseValue = merged[key]

			const canMergeNestedObjects =
				baseValue !== null &&
				typeof baseValue === 'object' &&
				!Array.isArray(baseValue) &&
				scenarioValue !== null &&
				typeof scenarioValue === 'object' &&
				!Array.isArray(scenarioValue)

			merged[key] = canMergeNestedObjects
				? mergeLocaleMessages(baseValue as LocaleMessages, scenarioValue as LocaleMessages)
				: scenarioValue
		}

		return merged
	}

	const loadScenarioTranslations = async (scenarioId: string, localeCode: string) => {

		const requestId = ++scenarioLocaleRequestId
		let baseMessages = baseLocaleMessages.get(localeCode)

		if (!baseMessages) {

			baseMessages = getLocaleMessage(localeCode) as LocaleMessages
			baseLocaleMessages.set(localeCode, baseMessages)
		}

		const response = await fetch(`/fgfactory/scenarios/${scenarioId}/locales/${localeCode}.json`)
		if (requestId !== scenarioLocaleRequestId) return

		if (response.status === 404) {

			setLocaleMessage(localeCode, baseMessages)
			return
		}

		if (!response.ok) {
			throw new Error(`Failed to load scenario translations: ${response.status} ${response.statusText}`)
		}

		const scenarioMessages: unknown = await response.json()
		if (!scenarioMessages || typeof scenarioMessages !== 'object' || Array.isArray(scenarioMessages))
			throw new Error(`Invalid scenario translation file for locale "${localeCode}"`)

		if (requestId !== scenarioLocaleRequestId) return

		setLocaleMessage(localeCode, mergeLocaleMessages(baseMessages, scenarioMessages as LocaleMessages))
	}

	watch([() => gameStore.currentScenarioId, locale], async ([scenarioId, localeCode]) => {

		if (!isScenarioLocalizationReady) return

		try {

			await loadScenarioTranslations(scenarioId, localeCode)
		}
		catch (err: any) {

			loadingError.value = err.message
			console.error(err)
		}
	})

	// Page loading

	const isLoading = ref<boolean>(true)
	const loadingError = ref<string | null>(null)
		
	let hasLoadedGame = false

	const saveOnPageHide = () => {

		if (hasLoadedGame && !gameStore.isRefreshing) gameStore.saveLocalData()
	}

	const handleVisibilityChange = () => {

		if (document.hidden) {

			if (animationFrameId !== null)
				cancelAnimationFrame(animationFrameId)

			lastTimestamp = 0
			tickAccumulator = 0
			animationFrameId = null

			return
		}

		if (hasLoadedGame) {

			void gameStore.processOfflineProgress()
				.then(scheduleNextTick)
				.catch((err: unknown) => {
					loadingError.value = err instanceof Error ? err.message : String(err)
					console.error(err)
				})
		}
	}

	onMounted(async () => {

		isLoading.value = true
		loadingError.value = null

		window.addEventListener('pagehide', saveOnPageHide)
		document.addEventListener('visibilitychange', handleVisibilityChange)

		try {

			await gameStore.loadLocalData()

			await loadScenarioTranslations(gameStore.currentScenarioId, locale.value)
			isScenarioLocalizationReady = true

			hasLoadedGame = true
		
			scheduleNextTick()

			gameStore.startAutoSave(30000)
		}
		catch (err: any) {

			loadingError.value = err.message
			console.error(err)
		}
		finally {

			isLoading.value = false
		}
	})

	onBeforeUnmount(() => {

		window.removeEventListener('pagehide', saveOnPageHide)
		document.removeEventListener('visibilitychange', handleVisibilityChange)

		saveOnPageHide()

		gameStore.stopAutoSave()

		if (animationFrameId !== null)
			cancelAnimationFrame(animationFrameId)

		lastTimestamp = 0
		tickAccumulator = 0
		animationFrameId = null
	})

	// Data

	const groupedMissions = computed(() => {

		return gameStore.items
			.filter((item: any) => item.type === 'mission')
			.reduce((groups: Record<string, any[]>, item: any) => {

			const group = item.group

			const groupMissions = groups[group] || (groups[group] = [])
			groupMissions.push(item)

			return groups
		}, {})
	})

	const groupedItems = computed(() => {

		return gameStore.items
			.filter((item: any) => (item.type === 'item' || item.type === 'energy') && gameStore.unlockedItemIds.includes(item.id))
			.reduce((groups: Record<string, any[]>, item: any) => {

			const group = item.group

			const groupItems = groups[group] || (groups[group] = [])
			groupItems.push(item)

			return groups
		}, {})
	})

	const groupedMachines = computed(() => {

		return gameStore.items
			.filter((item: any) => (item.type === 'machine' || item.type === 'conveyor' || item.type === 'storer') && gameStore.unlockedItemIds.includes(item.id))
			.reduce((groups: Record<string, any[]>, item: any) => {

			const group = item.group

			const groupMachines = groups[group] || (groups[group] = [])
			groupMachines.push(item)

			return groups
		}, {})
	})

</script>

<template>

	<div class="min-h-screen text-neutral-100 flex flex-col">

		<!-- Loading Card -->
		<div v-if="isLoading || gameStore.isOfflineProgressing" class="flex flex-col items-center justify-center min-h-screen py-12 px-4 text-center">
			<UCard :ui="{ 'body': 'p-3 sm:p-3 max-w-md' }">
				<div class="space-y-2">

					<h1 class="text-xl font-bold text-white flex items-center justify-center gap-2">
						<img src="/favicon.png" :alt="$t('gameName')" class="size-6 object-contain" />
						{{ $t('gameName') }}
					</h1>

					<div class="flex flex-col space-y-1 items-center">
						<span class="text-primary text-xs">{{ $t('loading.text') }}</span>
						<UProgress size="xs" animation="carousel" class="w-64" />
					</div>

				</div>
			</UCard>
		</div>

		<!-- Error Screen -->
		<div v-else-if="loadingError" class="flex flex-col items-center justify-center min-h-screen py-12 px-4 text-center">
			<UCard :ui="{ 'body': 'p-3 sm:p-3 max-w-md' }">
				<div class="space-y-2 items-center">

					<div class="flex flex-col space-y-1">
						<UIcon name="i-lucide-alert-triangle" class="w-12 h-12 text-error mx-auto" />
						<h2 class="text-lg font-semibold text-white">{{ $t('loading.error') }}</h2>
						<p class="text-sm text-error italic">"{{ loadingError }}"</p>
					</div>

					<UButton color="error" variant="subtle" block @click="gameStore.wipeLocalData()">
						{{ $t('loading.error_button') }}
					</UButton>

				</div>
			</UCard>
		</div>

		<!-- Main Screen -->
		<main v-else class="flex-1 flex flex-col">

			<!-- Page Header -->
			<div class="fixed top-0 z-50 w-full">
				<UContainer class="px-3 sm:px-3 lg:px-3 py-2 backdrop-blur max-w-sm mx-auto bg-neutral-900/70 space-y-3">

					<header class="flex justify-between gap-3">

						<h1 class="text-lg font-bold text-neutral-900 dark:text-white flex items-center justify-center gap-2">
							<img src="/favicon.png" :alt="$t('gameName')" class="size-5" />
							{{ gameStore.customGameName || $t('gameName') }}
						</h1>

						<div class="flex items-center gap-3">

							<UTooltip :text="$t('info.title')">
								<UButton color="error" variant="ghost" icon="i-lucide-info" square size="sm"
									@click="gameStore.isInfoModalOpen = true" />
							</UTooltip>

							<UTooltip :text="$t('options.title')">
								<UButton color="primary" variant="ghost" icon="i-lucide-settings" square size="sm"
									@click="gameStore.isOptionsModalOpen = true" />
							</UTooltip>

							<UTooltip :text="$t('scenarios.title')">
								<UButton color="primary" variant="ghost" icon="i-lucide-settings-2" square size="sm"
									@click="gameStore.isScenariosModalOpen = true" />
							</UTooltip>

						</div>

					</header>

					<div class="grid grid-cols-3 gap-2">

						<!-- Missions -->
						<UPopover v-model:open="gameStore.menuMissionOpen" mode="hover" enable-touch>

							<UButton icon="i-lucide-award" :label="$t('tabs.mission')" variant="soft" size="sm" block
								:color="gameStore.selectedItem?.type === 'mission' ? 'primary' : 'neutral'"
								:disabled="Object.keys(groupedMissions).length === 0"
								:class="gameStore.selectedItem?.type === 'mission' ? '' : 'text-muted'" />

							<template #content>
								<div class="w-2xs sm:w-lg md:w-xl lg:w-2xl p-3 space-y-4">

									<div v-for="(items, group) in groupedMissions" :key="group" class="space-y-2">

										<h2 class="text-xs font-semibold text-neutral-400">{{ $t('groups.' + group) }}</h2>

										<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-2 gap-y-1">
											<div v-for="item in items" :key="item.id">

												<UButton v-if="item.count > 0" variant="soft" color="success" size="sm" block
													:disabled="true" class="flex items-center gap-2">
													<img :src="gameStore.itemImgs[item.id]" class="size-3" />
													<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[item.id]) }}</span>
													<UIcon name="i-lucide-award" />
												</UButton>

												<UButton v-else-if="!gameStore.unlockedItemIds.includes(item.id)" variant="soft" color="neutral" size="sm" block
													:disabled="true" class="flex items-center gap-2">
													<UIcon name="i-lucide-lock" />
													<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[item.id]) }}</span>
												</UButton>

												<UButton v-else variant="soft" size="sm" block
													:color="item.id === gameStore.selectedItem?.id ? 'primary' : 'neutral'"
													:disabled="item.id === gameStore.selectedItem?.id"
													@click="gameStore.selectItem(item.id)"
													class="flex items-center gap-2">
													<img :src="gameStore.itemImgs[item.id]" class="size-3" />
													<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[item.id]) }}</span>
													<UIcon v-if="item.count > 0" name="i-lucide-award" class="text-success" />
												</UButton>

											</div>
										</div>

									</div>

								</div>
							</template>

						</UPopover>

						<!-- Items -->
						<UPopover v-model:open="gameStore.menuItemOpen" mode="hover" enable-touch>

							<UButton icon="i-lucide-boxes" :label="$t('tabs.item')" variant="soft" size="sm" block
								:color="gameStore.selectedItem?.type === 'item' || gameStore.selectedItem?.type === 'energy' ? 'primary' : 'neutral'"
								:disabled="Object.keys(groupedItems).length === 0"
								:class="gameStore.selectedItem?.type === 'item' || gameStore.selectedItem?.type === 'energy' ? '' : 'text-muted'" />

							<template #content>
								<div class="w-2xs sm:w-lg md:w-xl lg:w-2xl p-3 space-y-4">

									<div v-if="Object.keys(groupedItems).length === 0" class="text-xs text-center italic text-muted">{{ $t('item.noItem') }}</div>

									<div v-for="(items, group) in groupedItems" :key="group" class="space-y-2">

										<h2 class="text-xs font-semibold text-neutral-400">{{ $t('groups.' + group) }}</h2>

										<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-2 gap-y-1">
											<div v-for="item in items" :key="item.id">

												<UButton variant="soft" size="sm" block
													:color="item.id === gameStore.selectedItem?.id ? 'primary' : 'neutral'"
													@click="gameStore.selectItem(item.id)"
													class="flex items-center gap-2">

													<img :src="gameStore.itemImgs[item.id]" class="size-3" />
													<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[item.id]) }}</span>

													<span v-if="item.count >= gameStore.maxCapacities[item.id]" class="text-error font-semibold">{{ formatNumber(item.count) }}</span>
													<span v-else-if="item.count > 0" class="text-white font-semibold">{{ formatNumber(item.count) }}</span>
													<span v-else-if="item.count < 0" class="text-error font-semibold">{{ formatNumber(item.count) }}</span>
													<span v-else class="text-muted font-semibold">{{ formatNumber(item.count) }}</span>
													
												</UButton>

											</div>
										</div>

									</div>

								</div>
							</template>

						</UPopover>

						<!-- Machines -->
						<UPopover v-model:open="gameStore.menuMachineOpen" mode="hover" enable-touch>

							<UButton icon="i-lucide-factory" :label="$t('tabs.machine')" variant="soft" size="sm" block
								:color="gameStore.selectedItem?.type === 'machine' || gameStore.selectedItem?.type === 'conveyor' || gameStore.selectedItem?.type === 'storer' ? 'primary' : 'neutral'"
								:disabled="Object.keys(groupedMachines).length === 0"
								:class="gameStore.selectedItem?.type === 'machine' || gameStore.selectedItem?.type === 'conveyor' || gameStore.selectedItem?.type === 'storer' ? '' : 'text-muted'" />

							<template #content>
								<div class="w-2xs sm:w-lg md:w-xl lg:w-2xl p-3 space-y-4">

									<div v-if="Object.keys(groupedMachines).length === 0" class="text-xs text-center italic text-muted">{{ $t('machine.noMachine') }}</div>

									<div v-for="(items, group) in groupedMachines" :key="group" class="space-y-2">

										<h2 class="text-xs font-semibold text-neutral-400">{{ $t('groups.' + group) }}</h2>

										<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-2 gap-y-1">
											<div v-for="item in items" :key="item.id">

												<UButton variant="soft" size="sm" block
													:color="item.id === gameStore.selectedItem?.id ? 'primary' : 'neutral'"
													:disabled="item.id === gameStore.selectedItem?.id"
													@click="gameStore.selectItem(item.id)"
													class="flex items-center gap-2">

													<img :src="gameStore.itemImgs[item.id]" class="size-3" />
													<span class="flex-1 text-start truncate">{{ $t(gameStore.itemNames[item.id]) }}</span>
													<UBadge size="xs" variant="subtle" :color="gameStore.availableCounts[item.id] > 0 ? 'success' : 'neutral'">
														<span :class="gameStore.availableCounts[item.id] <= 0 ? 'text-muted' : ''">{{ formatNumber(gameStore.availableCounts[item.id]) }}</span>
													</UBadge>

													<span v-if="item.count >= gameStore.maxCapacities[item.id]" class="text-error font-semibold">{{ formatNumber(item.count) }}</span>
													<span v-else-if="item.count > 0" class="text-white font-semibold">{{ formatNumber(item.count) }}</span>
													<span v-else-if="item.count < 0" class="text-error font-semibold">{{ formatNumber(item.count) }}</span>
													<span v-else class="text-muted font-semibold">{{ formatNumber(item.count) }}</span>
													
												</UButton>

											</div>
										</div>

									</div>

								</div>
							</template>

						</UPopover>

					</div>

				</UContainer>
			</div>

			<!-- Page Content -->
			<div class="flex-1 flex flex-col">
				<UContainer class="pt-[96px] pb-[48px] flex-1 sm:px-3 lg:px-3 max-w-sm mx-auto bg-neutral-900/70 px-3 flex flex-col space-y-8">
					<slot />
				</UContainer>
			</div>

		</main>

	</div>

	<!-- Info Modal -->
	<ModalInfo v-model:open="gameStore.isInfoModalOpen" />

	<!-- Options Modal -->
	<ModalOptions v-model:open="gameStore.isOptionsModalOpen" />

	<!-- Scenarios Modal -->
	<ModalScenarios v-model:open="gameStore.isScenariosModalOpen" />

	<!-- Victory Modal -->
	<ModalVictory v-model:open="gameStore.isVictoryModalOpen" />

	<div v-if="gameStore.isOfflineProgressing && !isLoading" class="fixed inset-0 z-[100] bg-neutral-950/50" />

</template>

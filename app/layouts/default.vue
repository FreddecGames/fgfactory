<script setup lang="ts">

	const appPath = useAppPath()

	const { app: { baseURL } } = useRuntimeConfig()

	import { GAME_TICK_SECONDS, useGameStore } from '~/stores/game'

	const gameStore = useGameStore()

	// Routing

	const route = useRoute()

	const LAST_TAB_STORAGE_KEY = 'fgfactory:last-tab'

	const getRouteTab = (): string | undefined => {

		return typeof route.params.tab === 'string' ? route.params.tab : undefined
	}

	const getStoredTab = (): string | undefined => {

		if (!import.meta.client) return undefined
		return sessionStorage.getItem(LAST_TAB_STORAGE_KEY) ?? undefined
	}

	const storeTab = (tab: string) => {

		if (import.meta.client) sessionStorage.setItem(LAST_TAB_STORAGE_KEY, tab)
	}

	const navigateToTab = (tab: string, replace = false) => {

		return navigateTo({
			path: `/${tab}`,
			replace,
		})
	}

	const syncRouteToTab = async () => {

		if (gameStore.tabs.length === 0) return

		const routeTab = getRouteTab()
		const validTabIds = gameStore.tabs.map(tab => tab.id)

		if (routeTab && validTabIds.includes(routeTab)) {

			gameStore.selectedTab = routeTab
			storeTab(routeTab)
			return
		}

		const storedTab = getStoredTab()
		const fallbackTab = storedTab && validTabIds.includes(storedTab)
			? storedTab
			: gameStore.tabs[0]?.id

		if (!fallbackTab) return

		gameStore.selectedTab = fallbackTab
		storeTab(fallbackTab)
		await navigateToTab(fallbackTab, true)
	}

	const selectTab = (tab: string | number) => {

		const tabId = String(tab)

		if (!gameStore.tabs.some(item => item.id === tabId) || getRouteTab() === tabId) return

		void navigateToTab(tabId)
	}

	watch(() => route.params.tab, () => { void syncRouteToTab() })

	watch(() => gameStore.tabs, () => { void syncRouteToTab() })

	// Translations

	const { locale, getLocaleMessage, setLocaleMessage } = useI18n()

	type LocaleMessages = Record<string, unknown>

	const baseLocaleMessages = new Map<string, LocaleMessages>()

	let scenarioLocaleRequestId = 0

	const loadScenarioTranslations = async (scenarioId: string, localeCode: string) => {

		const requestId = ++scenarioLocaleRequestId
		let baseMessages = baseLocaleMessages.get(localeCode)

		if (!baseMessages) {

			baseMessages = getLocaleMessage(localeCode) as LocaleMessages
			baseLocaleMessages.set(localeCode, baseMessages)
		}

		const response = await fetch(appPath(`/scenarios/${scenarioId}/locales/${localeCode}.json`))
		if (requestId !== scenarioLocaleRequestId) return

		if (response.status === 404) {

			setLocaleMessage(localeCode, baseMessages as Parameters<typeof setLocaleMessage>[1])
			return
		}

		if (!response.ok) {
			throw new Error(`Failed to load scenario translations: ${response.status} ${response.statusText}`)
		}

		const scenarioMessages: unknown = await response.json()
		if (!scenarioMessages || typeof scenarioMessages !== 'object' || Array.isArray(scenarioMessages))
			throw new Error(`Invalid scenario translation file for locale "${localeCode}"`)

		if (requestId !== scenarioLocaleRequestId) return

		setLocaleMessage(
			localeCode,
			mergeLocaleMessages(baseMessages, scenarioMessages as LocaleMessages) as Parameters<typeof setLocaleMessage>[1]
		)
	}
	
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

			await gameStore.loadData(baseURL)

			await loadScenarioTranslations(gameStore.currentScenarioId, locale.value)

			hasLoadedGame = true

			await syncRouteToTab()
		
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

	// Game tick

	const fixedTickSeconds = GAME_TICK_SECONDS

	let lastTimestamp = 0
	let tickAccumulator = 0
	let animationFrameId: number | null = null

	const scheduleNextTick = () => {

		if (animationFrameId !== null || document.hidden || gameStore.isPaused)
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
	
	// Tabs

	import type { TabsItem } from '@nuxt/ui'

	const tabs = computed(() => {
		
		const results: TabsItem[] = []

		gameStore.tabs.forEach(tab => {

			results.push({ value:tab.id, label:$t('tabs.' + tab.id), icon:tab.icon, slot:tab.id })
		})

		return results
	})

</script>

<template>

	<!-- Loading -->
	<div v-if="isLoading" class="h-dvh flex flex-col items-center justify-center py-12 px-3 text-center">
		<div class="ring ring-accented rounded-md bg-neutral-900 p-3 space-y-3">

			<h1 class="text-xl font-bold text-white flex items-center justify-center gap-1.5">
				<img :src="appPath('/favicon.png')" :alt="$t('gameName')" class="size-6 object-contain" />
				{{ $t('gameName') }}
			</h1>

			<div class="flex flex-col space-y-1 items-center">
				<span class="text-primary text-xs">{{ $t('loading.text') }}</span>
				<UProgress size="xs" animation="carousel" class="w-64" />
			</div>

		</div>
	</div>

	<!-- Loading error -->
	<div v-else-if="loadingError" class="h-dvh flex flex-col items-center justify-center py-12 px-3 text-center">
		<div class="ring ring-accented rounded-md bg-neutral-900 p-3 space-y-3">

			<div class="flex flex-col space-y-1">
				<UIcon name="i-lucide-alert-triangle" class="w-12 h-12 text-error mx-auto" />
				<h2 class="text-lg font-semibold text-white">{{ $t('loading.error') }}</h2>
				<p class="text-sm text-error italic">"{{ loadingError }}"</p>
			</div>

		</div>
	</div>

	<!-- Main Screen -->
	<UContainer v-else :ui="{ base:'px-0 sm:px-0 lg:px-0' }" class="h-dvh max-w-none select-none overflow-hidden flex flex-col">

		<!-- Header -->
		<UHeader :toggle="false" :ui="{ root:'border-accented', container:'max-w-3xl mx-auto px-3 sm:px-3 lg:px-3'}">

			<template #title>
				<h1 class="text-lg font-bold flex items-center gap-2">
					<img :src="appPath('/favicon.png')" :alt="$t('gameName')" class="size-5" />
					{{ $t('gameName') }}
				</h1>
			</template>

			<template #right>
				<div class="flex items-center gap-2">

					<UTooltip :text="$t('info.title')">
						<UButton color="error" variant="ghost" icon="i-lucide-info" square size="md"
							@click="gameStore.isInfoModalOpen = true" />
					</UTooltip>

					<UTooltip :text="$t('options.title')">
						<UButton color="primary" variant="ghost" icon="i-lucide-settings" square size="md"
							@click="gameStore.isOptionsModalOpen = true" />
					</UTooltip>

					<UTooltip :text="$t('scenarios.title')">
						<UButton color="primary" variant="ghost" icon="i-lucide-settings-2" square size="md"
							@click="gameStore.isScenariosModalOpen = true" />
					</UTooltip>

				</div>
			</template>

		</UHeader>

		<!-- Page -->
		<main class="flex-1 w-full max-w-3xl mx-auto overflow-y-auto px-3 mt-3 space-y-6">
			<slot />
		</main>

		<!-- Footer -->
		<UFooter :ui="{ container:'w-full max-w-3xl mx-auto px-3 sm:px-0 lg:px-0 py-0 lg:py-3 lg:flex lg:items-center lg:justify-between lg:gap-x-3', right:'lg:flex-none', center:'lg:flex-1', left:'lg:flex-none' }">
			<UTabs :model-value="gameStore.selectedTab" :items="tabs" @update:model-value="selectTab"
				:ui="{ list:'p-0 justify-around w-full', indicator:'inset-y-0', trigger:'flex-1 flex-col gap-1', label:'text-[10px]/3' }"
				class="w-full gap-0" />
		</UFooter>

	</UContainer>

	<!-- Info Modal -->
	<ModalInfo v-model:open="gameStore.isInfoModalOpen" />

	<!-- Options Modal -->
	<ModalOptions v-model:open="gameStore.isOptionsModalOpen" />

	<!-- Scenarios Modal -->
	<ModalScenarios v-model:open="gameStore.isScenariosModalOpen" />

	<!-- Victory Modal -->
	<ModalVictory v-model:open="gameStore.isVictoryModalOpen" />

</template>
import { defineStore } from 'pinia'

export const GAME_TICK_SECONDS = 0.05

const LOCAL_DATA_NAME = 'fgfactory_save'

const AVAILABLE_SCENARIOS = [

	{ id: 'satisfactory', name: 'scenarios.satisfactory' },
]

interface Victory {

	date: string
	scenarioId: string
	totalPlayTime: number
}

interface Tab {

	id: string
	icon: string
}

interface Item {

	id: string

	tab: string
	type: string
	group: string

	reqs?: { id: string, count: number }[]
	stack?: number
	costs?: { id: string, count: number }[]
	speed?: number
	energy?: number
	seconds?: number
	capacity?: number

	count: number
}

interface Recipe {

	id: string

	inputs?: { id: string, count: number }[]
	outputs: { id: string, count: number }[]
	seconds: number
}
interface Prod {

	id: string
	recipeId : string

	inputs?: { id: string, count: number }[]
	outputs: { id: string, count: number }[]
	seconds: number
	
	counts: number[]
	selectedCount: number

	machineId: string
	assignedCount: number

	isProcessing: boolean
	processCount: number
	remainingSeconds: number
}

interface Link {

	id: string
	destId: string
	sourceId: string

	max: number
	count: number

	conveyances: Conveyance[]
}

interface Conveyance {

	conveyorId: string
	capacity: number
	seconds: number

	counts: number[]
	selectedCount: number

	assignedCount: number

	isProcessing: boolean
	processCount: number
	remainingSeconds: number
}

interface Manual {

	id: string

	inputs?: { id: string, count: number }[]
	outputs: { id: string, count: number }[]
	seconds: number

	counts: number[]
	selectedCount: number

	isProcessing: boolean
	processCount: number
	remainingSeconds: number
}

interface Storage {

	id: string
	itemId: string

	stock: number

	counts: number[]
	selectedCount: number

	storerId: string
	assignedCount: number
}

export const useGameStore = defineStore('game', {

	state: () => ({

		isInfoModalOpen: false,
		isOptionsModalOpen: false,
		isVictoryModalOpen: false,
		isScenariosModalOpen: false,

		isPaused: false,
		isRefreshing: false,
		isOfflineProgressing: false,
		
		lastSaveDate: 0,
		saveIntervalId: null as ReturnType<typeof setInterval> | null,

		currentScenarioId: AVAILABLE_SCENARIOS[0]?.id as string,

		hasWon: false,
		totalPlayTime: 0,

		winConditions: null as Record<string, number> | null,

		tabs: [] as Tab[],
		items: [] as Item[],
		prods: [] as Prod[],
		links: [] as Link[],
		recipes: [] as Recipe[],
		manuals: [] as Manual[],
		storages: [] as Storage[],
		victories: [] as Victory[],

		selectedTab: undefined as string | undefined,

		itemMap: {} as Record<string, Item>,
		linkMap: {} as Record<string, Link>,

		prodRates: {} as Record<string, number>,
		maxCapacities: {} as Record<string, number>,
		availableCounts: {} as Record<string, number>,

		unlockedItemIds: [] as string[],
		unlockedProdIds: [] as string[],
		unlockedLinkIds: [] as string[],
		unlockedManualIds: [] as string[],
		unlockedStorageIds: [] as string[],
	}),

	getters: {

		scenarios: () => AVAILABLE_SCENARIOS,

		itemImgs: (state) => {

			const imgs: Record<string, string> = {}

			for (const item of state.items)
				imgs[item.id] = `scenarios/${state.currentScenarioId}/img/${item.id}.png`

			return imgs
		},

		itemNames: (state) => {

			const names: Record<string, string> = {}

			for (const item of state.items)
				names[item.id] = `items.${item.id}`

			return names
		},

		recipeImgs: (state) => {

			const imgs: Record<string, string> = {}

			for (const recipe of state.recipes)
				imgs[recipe.id] = `scenarios/${state.currentScenarioId}/img/${recipe.id}.png`

			return imgs
		},

		recipeNames: (state) => {

			const names: Record<string, string> = {}

			for (const recipe of state.recipes)
				names[recipe.id] = `recipes.${recipe.id}`

			return names
		},
	},

	actions: {

		// Local data

		encryptData(obj: any): string {

			const jsonString = JSON.stringify(obj)

			return btoa(encodeURIComponent(jsonString).replace(/%([0-9A-F]{2})/g, (_, p1) => {
				return String.fromCharCode(parseInt(p1, 16))
			}))
		},

		decryptData(cipherText: string): any {

			try {

				const decodedString = decodeURIComponent(Array.prototype.map.call(atob(cipherText), (c: string) => {
					return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
				}).join(''))
	
				return JSON.parse(decodedString)
			}
			catch (e) {

				console.error("decrypt_failed", e)
				return null
			}
		},

		getEncryptedData(): string {
			const localData = {

				isPaused: this.isPaused,

				lastSaveDate: this.lastSaveDate,

				currentScenarioId: this.currentScenarioId,

				hasWon: this.hasWon,
				totalPlayTime: this.totalPlayTime,

				items: this.items.filter(i => this.unlockedItemIds.includes(i.id)).map(i => ({
					id: i.id,
					count: i.count,
				})),

				prods: this.prods.filter(p => p.assignedCount > 0).map(p => ({
					id: p.id,
					selectedCount: p.selectedCount || 0,
					assignedCount: p.assignedCount || 0,
					isProcessing: p.isProcessing,
					processCount: p.processCount || 0,
					remainingSeconds: p.remainingSeconds || 0,
				})),

				links: this.links.filter(l => l.conveyances.some(c => c.assignedCount > 0)).map(l => ({
					id: l.id,
					count: l.count,
					conveyances: l.conveyances.filter(c => c.assignedCount > 0).map(c => ({
						conveyorId: c.conveyorId,
						selectedCount: c.selectedCount || 0,
						assignedCount: c.assignedCount || 0,
						isProcessing: c.isProcessing,
						processCount: c.processCount || 0,
						remainingSeconds: c.remainingSeconds || 0,
					})),
				})),

				manuals: this.manuals.filter(m => m.isProcessing).map(m => ({
					id: m.id, 
					processCount: m.processCount || 0,
					remainingSeconds: m.remainingSeconds || 0,
				})),

				storages: this.storages.filter(s => s.assignedCount > 0).map(s => ({
					id: s.id, 
					selectedCount: s.selectedCount || 0,
					assignedCount: s.assignedCount || 0,
				})),

				victories: this.victories.map(v => ({
					date: v.date,
					scenarioId: v.scenarioId,
					totalPlayTime: v.totalPlayTime,
				})),

				unlockedItemIds: this.unlockedItemIds,
			}

			return this.encryptData(localData)
		},

		saveLocalData() {

			if (!import.meta.client || this.isOfflineProgressing) return

			this.lastSaveDate = Date.now()

			const encryptedString = this.getEncryptedData()
			localStorage.setItem(LOCAL_DATA_NAME, encryptedString)
		},

		startAutoSave(intervalMs: number = 30000) {

			if (!import.meta.client) return

			this.stopAutoSave()

			this.saveIntervalId = setInterval(() => {
				this.saveLocalData()
			}, intervalMs)
		},

		stopAutoSave() {

			if (this.saveIntervalId) {

				clearInterval(this.saveIntervalId)
				this.saveIntervalId = null
			}
		},

		wipeData(baseURL: string) {

			if (!import.meta.client) return

			this.isRefreshing = true

			localStorage.removeItem(LOCAL_DATA_NAME)

			window.location.assign(withAppBase(baseURL, '/'))
		},
		
		resetData() {

			this.isPaused = false

			this.lastSaveDate = 0
			
			this.hasWon = false
			this.totalPlayTime = 0

			this.items = []
			this.prods = []
			this.links = []
			this.manuals = []
			this.storages = []

			this.unlockedItemIds = []

			this.updateProdRates()
			this.updateMaxCapacities()
			this.updateAvailableCounts()

			this.checkForNewUnlocks()
		},

		async importData(data: string, baseURL: string): Promise<boolean> {

			if (!data || data.trim() === '') return false
			if (!import.meta.client) return false

			this.isRefreshing = true
			this.stopAutoSave()

			localStorage.setItem(LOCAL_DATA_NAME, data)

			window.location.assign(withAppBase(baseURL, '/'))

			return true
		},

		async loadData(baseURL: string) {

			if (!import.meta.client) return

			let decryptedLocalData: any = null
			const rawLocalData = localStorage.getItem(LOCAL_DATA_NAME)
			if (rawLocalData) decryptedLocalData = this.decryptData(rawLocalData)
			
			// Scenario

			if (decryptedLocalData && decryptedLocalData.currentScenarioId !== undefined)
				this.currentScenarioId = decryptedLocalData.currentScenarioId

			if (!AVAILABLE_SCENARIOS.some(s => s.id === this.currentScenarioId))
				this.currentScenarioId = AVAILABLE_SCENARIOS[0]?.id as string
			
			const scenarioResponse = await fetch(withAppBase(baseURL, `/scenarios/${this.currentScenarioId}/data.json`))
			if (!scenarioResponse.ok)
				throw new Error(`Failed to load scenario data: ${scenarioResponse.status} ${scenarioResponse.statusText}`)

			const scenarioData = await scenarioResponse.json()
			if (!scenarioData)
				throw new Error(`Invalid scenario data: ${this.currentScenarioId}`)
			
			// Win conditions

			const winConditions = scenarioData.winConditions
				? Object.fromEntries(Object.entries(scenarioData.winConditions).map(([id, count]) => [id, Number(count)]))
				: null

			this.winConditions = winConditions

			// Tabs

			this.tabs = []

			scenarioData.tabs.forEach((tabData: any) => {

				const newTab: Tab = {
					
					id: tabData.id,
					icon: tabData.icon,
				}

				this.tabs.push(newTab)
			})
			
			this.selectedTab = this.tabs[0]?.id

			// Items & Storages

			this.items = []
			this.storages = []

			scenarioData.items.forEach((itemData: any) => {

				const itemReqs = itemData.reqs
					? Object.entries(itemData.reqs).map(([id, count]) => ({ id, count: Number(count) }))
					: undefined

				const itemCosts = itemData.costs
					? Object.entries(itemData.costs).map(([id, count]) => ({ id, count: Number(count) }))
					: undefined

				const newItem: Item = {
					
					id: itemData.id,
					tab: itemData.tab,
					type: itemData.type,
					group: itemData.group,

					reqs: itemReqs,
					stack: Number(itemData.stack) || Infinity,
					costs: itemCosts,
					speed: Number(itemData.speed) || 0,
					energy: Number(itemData.energy) || 0,
					seconds: Number(itemData.seconds) || 0,
					capacity: Number(itemData.capacity) || 0,

					count: Number(itemData.initialCount) || 0,
				}

				this.items.push(newItem)

				for (const storerData of scenarioData.items.filter((candidate: any) => candidate.type === 'storer' && candidate.usage === itemData.subtype)) {

					const newStorage: Storage = {

						id: `${itemData.id}_${storerData.id}`,
						itemId: itemData.id,

						stock: (Number(storerData.slots) || 0) * (Number(itemData.stack) || Infinity),
						
						counts: [1, 5, 10],
						selectedCount: 1,

						storerId: storerData.id,
						assignedCount: 0,
					}

					this.storages.push(newStorage)
				}
			})

			this.itemMap = {}
			this.items.forEach(item => { this.itemMap[item.id] = item })

			// Prods & Links & Manuals

			this.prods = []
			this.links = []
			this.manuals = []

			scenarioData.recipes.forEach((recipeData: any) => {

				const recipeOutputs = Object.entries(recipeData.outputs).map(([id, count]) => ({ id, count: Number(count) }))

				const recipeInputs = recipeData.inputs
					? Object.entries(recipeData.inputs).map(([id, count]) => ({ id, count: Number(count) }))
					: undefined

				const newRecipe: Recipe = {

					id: recipeData.id,

					inputs: recipeInputs,
					outputs: recipeOutputs,
					seconds: Number(recipeData.seconds) || 0,
				}

				this.recipes.push(newRecipe)

				if (recipeData.machines && recipeData.machines.length > 0) {

					if (recipeData.machines.includes('manual')) {

						const newManual: Manual = {

							id: `${recipeData.id}_manual`,

							inputs: recipeInputs,
							outputs: recipeOutputs,
							seconds: Number(recipeData.seconds) || 0,
														
							counts: [1, 5, 10],
							selectedCount: 1,

							isProcessing: false,
							processCount: 0,
							remainingSeconds: 0,
						}

						this.manuals.push(newManual)
					}

					for (const machineId of recipeData.machines.filter((candidate: any) => candidate !== 'manual')) {

						const machineData = scenarioData.items.find((candidate: any) => candidate.id === machineId)

						const machineInputs = recipeInputs ? [...recipeInputs] : []

						if (machineData.energy && !machineInputs.some((candidate: any) => candidate.id === 'energy'))
							machineInputs.unshift({ id:'energy', count:(Number(recipeData.seconds) || 0) / (Number(machineData.speed) || 1) * machineData.energy })

						const newProd: Prod = {

							id: `${recipeData.id}_${machineId}`,
							recipeId: recipeData.id,

							inputs: machineInputs.length > 0 ? machineInputs : undefined,
							outputs: recipeOutputs,
							seconds: (Number(recipeData.seconds) || 0) / (Number(machineData.speed) || 1),
							
							counts: [1, 5, 10],
							selectedCount: 1,

							machineId: machineId,
							assignedCount: 0,

							isProcessing: false,
							processCount: 0,
							remainingSeconds: 0,
						}

						this.prods.push(newProd)

						if (machineInputs.length > 0) {
							for (const input of machineInputs) {

								const inputData = scenarioData.items.find((candidate: any) => candidate.id === input.id)
								
								const conveyorDatas = scenarioData.items.filter((candidate: any) => candidate.type === 'conveyor' && candidate.usage === inputData.subtype)
								if (conveyorDatas.length > 0) {

									for (const output of recipeOutputs) {
										if (!this.links.some((candidate: any) => candidate.id === `${input.id}_${output.id}`)) {
											
											const newLink: Link = {

												id: `${input.id}_${output.id}`,
												destId: output.id,
												sourceId: input.id,

												max: inputData.stack,
												count: 0,

												conveyances: conveyorDatas.map((conveyorData: any) => ({
													
													conveyorId: conveyorData.id,
													seconds: Number(conveyorData.seconds) || 0,
													capacity: conveyorData.capacity,

													counts: [1, 5, 10],
													selectedCount: 1,

													assignedCount: 0,

													isProcessing: false,
													processCount: 0,
													remainingSeconds: 0,
												})),
											}

											this.links.push(newLink)
										}
									}
								}
							}
						}
					}
				}
			})

			this.linkMap = {}
			this.links.forEach(link => { this.linkMap[link.id] = link })			

			// Saved data

			if (decryptedLocalData) {
				
				console.log(decryptedLocalData)

				if (decryptedLocalData.isPaused !== undefined) this.isPaused = decryptedLocalData.isPaused

				if (decryptedLocalData.lastSaveDate !== undefined) this.lastSaveDate = decryptedLocalData.lastSaveDate

				if (decryptedLocalData.hasWon !== undefined) this.hasWon = decryptedLocalData.hasWon
				if (decryptedLocalData.totalPlayTime !== undefined) this.totalPlayTime = decryptedLocalData.totalPlayTime

				if (decryptedLocalData.items) {
					decryptedLocalData.items.forEach((savedItem: any) => {
						const item = this.items.find(i => i.id === savedItem.id)
						if (item) {
							item.count = savedItem.count >= item.count ? savedItem.count : item.count
						}
					})
				}

				if (decryptedLocalData.prods) {
					decryptedLocalData.prods.forEach((savedProd: any) => {
						const prod = this.prods.find(s => s.id === savedProd.id)
						if (prod) {
							prod.selectedCount = savedProd.selectedCount ?? 1
							prod.assignedCount = savedProd.assignedCount || 0
							prod.isProcessing = savedProd.isProcessing || false
							prod.processCount = savedProd.processCount || 0
							prod.remainingSeconds = savedProd.remainingSeconds || 0
						}
					})
				}

				if (decryptedLocalData.links) {
					decryptedLocalData.links.forEach((savedLink: any) => {
						const link = this.links.find(s => s.id === savedLink.id)
						if (link) {
							link.count = savedLink.count || 0

							if (savedLink.conveyances) {
								savedLink.conveyances.forEach((savedConveyance: any) => {
									const conveyance = link.conveyances.find(c => c.conveyorId === savedConveyance.conveyorId)
									if (!conveyance) return

									conveyance.selectedCount = savedConveyance.selectedCount ?? 1
									conveyance.assignedCount = savedConveyance.assignedCount || 0
									conveyance.isProcessing = savedConveyance.isProcessing || false
									conveyance.processCount = savedConveyance.processCount || 0
									conveyance.remainingSeconds = savedConveyance.remainingSeconds || 0
								})
							}
							else {
								const conveyance = link.conveyances[0]
								if (conveyance) {
									conveyance.selectedCount = savedLink.selectedCount ?? 1
									conveyance.assignedCount = savedLink.assignedCount || 0
									conveyance.isProcessing = savedLink.isProcessing || false
									conveyance.processCount = savedLink.processCount || 0
									conveyance.remainingSeconds = savedLink.remainingSeconds || 0
								}
							}
						}
					})
				}

				if (decryptedLocalData.manuals) {
					decryptedLocalData.manuals.forEach((savedManual: any) => {
						const manual = this.manuals.find(s => s.id === savedManual.id)
						if (manual) {
							manual.selectedCount = savedManual.selectedCount ?? 1
							manual.isProcessing = true
							manual.processCount = savedManual.processCount || 0
							manual.remainingSeconds = savedManual.remainingSeconds || 0
						}
					})
				}

				if (decryptedLocalData.storages) {
					decryptedLocalData.storages.forEach((savedStorage: any) => {
						const storage = this.storages.find(s => s.id === savedStorage.id)
						if (storage) {
							storage.selectedCount = savedStorage.selectedCount ?? 1
							storage.assignedCount = savedStorage.assignedCount ?? 0
						}
					})
				}

				this.victories = []

				if (decryptedLocalData.victories && decryptedLocalData.victories.length > 0) {
					decryptedLocalData.victories.forEach((victory: any) => {
						this.victories.push({
							date: victory.date,
							scenarioId: victory.scenarioId,
							totalPlayTime: victory.totalPlayTime,
						})
					})
				}

				this.unlockedProdIds = []
				this.unlockedLinkIds = []
				this.unlockedManualIds = []
				this.unlockedStorageIds = []

				if (Array.isArray(decryptedLocalData.unlockedItemIds)) {
					this.unlockedItemIds = decryptedLocalData.unlockedItemIds.filter((id: unknown): id is string =>
						typeof id === 'string' && Boolean(this.itemMap[id]))
				}
			}

			// Update state

			this.updateProdRates()
			this.updateMaxCapacities()
			this.updateAvailableCounts()

			this.checkForNewUnlocks()

			// Offline gains

			if (this.lastSaveDate > 0) await this.processOfflineProgress()
		},

		// Game tick

		togglePause() { this.isPaused = !this.isPaused },

		async processOfflineProgress() {

			if (!import.meta.client || this.isOfflineProgressing) return

			const now = Date.now()
			let offlineSeconds = Math.max(0, (now - this.lastSaveDate) / 1000)
			offlineSeconds = Math.min(offlineSeconds, 43200)
			if (offlineSeconds <= 0) return

			if (this.isPaused) {
				this.lastSaveDate = now
				return
			}

			this.isOfflineProgressing = true

			try {

				while (offlineSeconds > 0) {

					this.processGameTick(0)

					let nextEventSeconds = Infinity

					for (const manual of this.manuals) {
						if (manual.isProcessing)
							nextEventSeconds = Math.min(nextEventSeconds, manual.remainingSeconds)
					}

					for (const link of this.links) {
						for (const conveyance of link.conveyances) {
							if (conveyance.isProcessing)
								nextEventSeconds = Math.min(nextEventSeconds, conveyance.remainingSeconds)
						}
					}

					for (const prod of this.prods) {
						if (prod.isProcessing)
							nextEventSeconds = Math.min(nextEventSeconds, prod.remainingSeconds)
					}

					if (nextEventSeconds === Infinity) {
						if (!this.hasWon) this.totalPlayTime += offlineSeconds
						break
					}

					const currentTick = Math.min(offlineSeconds, nextEventSeconds)
					this.processGameTick(currentTick, true)
					offlineSeconds -= currentTick
				}

				this.lastSaveDate = now
			}
			finally {

				this.isOfflineProgressing = false
			}
		},

		processGameTick(deltaSeconds: number, skipNewlyStartedProcessDecrement = false) {

			if (this.isPaused) return

			if (!this.hasWon) this.totalPlayTime += deltaSeconds

			const itemCounts: Record<string, number> = {}
			this.items.forEach(item => { itemCounts[item.id] = item.count })

			// Manuals

			for (const manual of this.manuals) {

				if (!manual.isProcessing) continue

				manual.remainingSeconds -= deltaSeconds
				if (manual.remainingSeconds <= 0) {

					for (const output of manual.outputs) {
						itemCounts[output.id] = Math.min(
							(itemCounts[output.id] ?? 0) + output.count * manual.processCount,
							this.maxCapacities[output.id] ?? this.itemMap[output.id]?.stack ?? Infinity,
						)
					}

					manual.isProcessing = false
					manual.processCount = 0
					manual.remainingSeconds = 0
				}
			}

			// Links

			for (const link of this.links) {

				for (const conveyance of link.conveyances) {

					const wasProcessing = conveyance.isProcessing

					if (!conveyance.isProcessing) {

						const sourceCount = itemCounts[link.sourceId] ?? 0

						if (conveyance.assignedCount <= 0 || sourceCount <= 0) continue

						let processCount = Math.min(Math.floor(sourceCount / conveyance.capacity), conveyance.assignedCount)

						if (processCount > 0) {
							processCount = Math.min(Math.floor((link.max - link.count) / conveyance.capacity), processCount)
							if (processCount <= 0 && link.count < link.max) processCount = 1
						}

						if (processCount > 0) {

							itemCounts[link.sourceId] = sourceCount - conveyance.capacity * processCount

							conveyance.isProcessing = true
							conveyance.processCount = processCount
							conveyance.remainingSeconds = conveyance.seconds
						}
						else {

							conveyance.isProcessing = false
						}
					}

					if (conveyance.isProcessing && (!skipNewlyStartedProcessDecrement || wasProcessing)) {

						conveyance.remainingSeconds -= deltaSeconds
						if (conveyance.remainingSeconds <= 0) {

							link.count += conveyance.capacity * conveyance.processCount
							if (link.count > link.max) link.count = link.max

							conveyance.isProcessing = false
						}
					}
				}
			}

			// Prods

			for (const prod of this.prods) {

				const wasProcessing = prod.isProcessing

				if (!prod.isProcessing) {

					if (prod.assignedCount <= 0) continue

					let processCount = prod.assignedCount

					if (prod.inputs) {
						for (const output of prod.outputs) {
							for (const input of prod.inputs) {
								const link = this.linkMap[input.id + '_' + output.id]!
								processCount = Math.min(Math.floor(link.count / input.count), processCount)
							}
						}
					}

					if (processCount > 0) {
						for (const output of prod.outputs) {
							const itemCount = itemCounts[output.id] ?? 0
							const maxCapacity = this.maxCapacities[output.id]!
							processCount = Math.min(Math.floor((maxCapacity - itemCount) / output.count), processCount)
							if (processCount <= 0 && itemCount < maxCapacity) processCount = 1
						}
					}

					if (processCount > 0) {

						if (prod.inputs) {
							for (const output of prod.outputs) {
								for (const input of prod.inputs) {
									const link = this.linkMap[input.id + '_' + output.id]!
									link.count -= input.count * processCount
								}
							}
						}

						prod.isProcessing = true
						prod.processCount = processCount
						prod.remainingSeconds = prod.seconds
					}
					else {

						prod.isProcessing = false
					}
				}

				if (prod.isProcessing && (!skipNewlyStartedProcessDecrement || wasProcessing)) {

					prod.remainingSeconds -= deltaSeconds
					if (prod.remainingSeconds <= 0) {

						for (const output of prod.outputs) {
							itemCounts[output.id] = (itemCounts[output.id] ?? 0) + output.count * prod.processCount
							if (itemCounts[output.id]! > this.maxCapacities[output.id]!) itemCounts[output.id] = this.maxCapacities[output.id]!
						}

						prod.isProcessing = false
					}
				}
			}

			// Update

			let toUpdate = false

			this.items.forEach(item => {
				if (item.count !== itemCounts[item.id]) {
					item.count = itemCounts[item.id] ?? 0
					toUpdate = true
				}
			})

			if (toUpdate) {
				this.updateAvailableCounts()
				this.checkForNewUnlocks()
			}

			// Victory

			this.checkForVictory()
		},

		// Scenario actions
		
		resetCurrentScenario(baseURL: string) {

			if (!import.meta.client) return

			this.isRefreshing = true
			this.stopAutoSave()

			this.resetData()

			const data = this.getEncryptedData()
			localStorage.setItem(LOCAL_DATA_NAME, data)

			window.location.assign(withAppBase(baseURL, '/'))
		},

		async switchScenario(newScenarioId: string, baseURL: string) {

			if (!import.meta.client) return

			this.isRefreshing = true
			this.stopAutoSave()

			this.resetData()
			
			this.currentScenarioId = newScenarioId

			const encryptedString = this.getEncryptedData()
			localStorage.setItem(LOCAL_DATA_NAME, encryptedString)

			window.location.assign(withAppBase(baseURL, '/'))
		},

		// State actions

		checkForVictory() {

			if (!this.winConditions || this.hasWon) return

			let isVictorious = true
			
			for (const [id, condition] of Object.entries(this.winConditions))
				if (this.itemMap[id] && this.itemMap[id].count < condition) {
					isVictorious = false
					break
				}

			if (isVictorious && !this.hasWon) {

				this.hasWon = true

				this.victories.push({

					date: new Date().toLocaleString(),
					scenarioId: this.currentScenarioId ?? AVAILABLE_SCENARIOS[0]?.id ?? 'unknown',
					totalPlayTime: this.totalPlayTime,
				})
			}
		},

		updateProdRates(): void {

			const rates: Record<string, number> = {}

			for (const item of this.items)
				rates[item.id] = 0

			for (const prod of this.prods) {
				for (const output of prod.outputs) {
					rates[output.id] = (rates[output.id] ?? 0) + (output.count / prod.seconds * prod.assignedCount)
				}
			}

			for (const link of this.links) {
				for (const conveyance of link.conveyances) {
					rates[link.sourceId] = (rates[link.sourceId] ?? 0) - (conveyance.capacity / conveyance.seconds * conveyance.assignedCount)
				}
			}

			this.prodRates = rates
		},

		updateMaxCapacities(): void {

			const maxs: Record<string, number> = {}

			for (const item of this.items)
				maxs[item.id] = item.stack ?? Infinity

			for (const storage of this.storages) {

				if (storage.assignedCount < 1) continue

				const item = this.itemMap[storage.itemId]
				if (!item) continue

				maxs[storage.itemId] = storage.stock * storage.assignedCount
			}

			this.maxCapacities = maxs
		},

		updateAvailableCounts(): void {

			const counts: Record<string, number> = {}

			for (const item of this.items) {
				if (item.type === 'machine' || item.type === 'conveyor' || item.type === 'storer') {
					counts[item.id] = item.count
				}
			}

			for (const prod of this.prods) {
				counts[prod.machineId] = (counts[prod.machineId] ?? 0) - prod.assignedCount
			}

			for (const link of this.links) {
				for (const conveyance of link.conveyances) {
					counts[conveyance.conveyorId] = (counts[conveyance.conveyorId] ?? 0) - conveyance.assignedCount
				}
			}

			for (const storage of this.storages) {
				counts[storage.storerId] = (counts[storage.storerId] ?? 0) - storage.assignedCount
			}

			this.availableCounts = counts
		},

		checkForNewUnlocks(): void {

			// Items

			let hasNewUnlock = false

			const unlockedItemIds = new Set(this.unlockedItemIds)

			for (const item of this.items) {

				let requirementsMet = true

				if (item.reqs) {
					item.reqs.forEach(req => {
						const requiredItem = this.itemMap[req.id]
						if (!requiredItem || requiredItem.count < req.count) {
							requirementsMet = false
							return
						}
					})
				}

				if (requirementsMet && !unlockedItemIds.has(item.id)) {
					unlockedItemIds.add(item.id)
					hasNewUnlock = true
				}
			}

			if (hasNewUnlock) this.unlockedItemIds = [...unlockedItemIds]

			// Prods

			hasNewUnlock = false

			const unlockedProdIds = new Set(this.unlockedProdIds)

			for (const prod of this.prods) {

				let requirementsMet = true

				if (!this.unlockedItemIds.includes(prod.machineId)) requirementsMet = false

				if (prod.inputs) {
					prod.inputs.forEach(input => {
						if (!this.unlockedItemIds.includes(input.id)) {
							requirementsMet = false
							return
						}
					})
				}

				prod.outputs.forEach(output => {
					if (!this.unlockedItemIds.includes(output.id)) {
						requirementsMet = false
						return
					}
				})

				if (requirementsMet && !unlockedProdIds.has(prod.id)) {
					unlockedProdIds.add(prod.id)
					hasNewUnlock = true
				}
			}

			if (hasNewUnlock) this.unlockedProdIds = [...unlockedProdIds]

			// Links

			hasNewUnlock = false

			const unlockedLinkIds = new Set(this.unlockedLinkIds)

			for (const link of this.links) {

				let requirementsMet = true

				if (!this.unlockedItemIds.includes(link.destId)) requirementsMet = false
				if (!this.unlockedItemIds.includes(link.sourceId)) requirementsMet = false
				if (!link.conveyances.some(c => this.unlockedItemIds.includes(c.conveyorId))) requirementsMet = false
				
				if (!this.prods.some(prod =>
					this.unlockedProdIds.includes(prod.id) &&
					prod.inputs?.some(input => input.id === link.sourceId) &&
					prod.outputs.some(output => output.id === link.destId))) requirementsMet = false

				if (requirementsMet && !unlockedLinkIds.has(link.id)) {
					unlockedLinkIds.add(link.id)
					hasNewUnlock = true
				}
			}

			if (hasNewUnlock) this.unlockedLinkIds = [...unlockedLinkIds]

			// Manuals

			hasNewUnlock = false

			const unlockedManualIds = new Set(this.unlockedManualIds)

			for (const manual of this.manuals) {

				let requirementsMet = true

				if (manual.inputs) {
					manual.inputs.forEach(input => {
						if (!this.unlockedItemIds.includes(input.id)) {
							requirementsMet = false
							return
						}
					})
				}

				manual.outputs.forEach(output => {
					if (!this.unlockedItemIds.includes(output.id)) {
						requirementsMet = false
						return
					}
				})

				if (requirementsMet && !unlockedManualIds.has(manual.id)) {
					unlockedManualIds.add(manual.id)
					hasNewUnlock = true
				}
			}

			if (hasNewUnlock) this.unlockedManualIds = [...unlockedManualIds]

			// Storages

			hasNewUnlock = false

			const unlockedStorageIds = new Set(this.unlockedStorageIds)

			for (const storage of this.storages) {

				let requirementsMet = true

				if (!this.unlockedItemIds.includes(storage.storerId)) requirementsMet = false

				if (!this.unlockedItemIds.includes(storage.itemId)) requirementsMet = false

				if (requirementsMet && !unlockedStorageIds.has(storage.id)) {
					unlockedStorageIds.add(storage.id)
					hasNewUnlock = true
				}
			}

			if (hasNewUnlock) this.unlockedStorageIds = [...unlockedStorageIds]
		},

		// Mission actions

		canCompleteMission(item: Item): number {

			if (item.count > 0) return -1

			if (item.costs) {
				for (const cost of item.costs) {
					const costItem = this.itemMap[cost.id]
					if (!costItem || costItem.count < cost.count) return -2
				}
			}

			return 0
		},

		completeMission(item: Item): void {

			if (this.canCompleteMission(item) !== 0) return

			if (item.costs) {
				for (const cost of item.costs) {
					const costItem = this.itemMap[cost.id]
					if (costItem) costItem.count -= cost.count
				}
			}

			item.count += 1

			this.checkForNewUnlocks()
		},

		// Prod actions

		canAssignProdMachine(prod: Prod, count: number): number {

			if (!Number.isFinite(count) || count < 1) return -1
			if ((this.availableCounts[prod.machineId] ?? 0) < count) return -2

			return 0
		},

		assignProdMachine(prod: Prod, count: number = 1): void {

			if (this.canAssignProdMachine(prod, count) !== 0) return

			prod.assignedCount += count

			this.updateAvailableCounts()
			this.updateProdRates()
		},

		canUnassignProdMachine(prod: Prod, count: number = 1): number {
			
			if (!Number.isFinite(count) || count < 1) return -1
			if (prod.assignedCount < count) return -1

			return 0
		},

		unassignProdMachine(prod: Prod, count: number = 1): void {

			if (this.canUnassignProdMachine(prod, count) !== 0) return

			prod.assignedCount -= count

			this.updateAvailableCounts()
			this.updateProdRates()
		},

		// Link actions

		canAssignLinkConveyor(conveyance: Conveyance, count: number): number {

			if (!Number.isFinite(count) || count < 1) return -1
			if ((this.availableCounts[conveyance.conveyorId] ?? 0) < count) return -2

			return 0
		},

		assignLinkConveyor(conveyance: Conveyance, count: number = 1): void {

			if (this.canAssignLinkConveyor(conveyance, count) !== 0) return

			conveyance.assignedCount += count

			this.updateAvailableCounts()
			this.updateProdRates()
		},

		canUnassignLinkConveyor(conveyance: Conveyance, count: number = 1): number {
			
			if (!Number.isFinite(count) || count < 1) return -1
			if (conveyance.assignedCount < count) return -2

			return 0
		},

		unassignLinkConveyor(conveyance: Conveyance, count: number = 1): void {

			if (this.canUnassignLinkConveyor(conveyance, count) !== 0) return

			conveyance.assignedCount -= count

			this.updateAvailableCounts()
			this.updateProdRates()
		},

		// Manual actions

		canManualStart(manual: Manual, count: number = 1): number {

			if (manual.isProcessing) return -3

			if (!Number.isFinite(count) || count < 1) return -1

			for (const output of manual.outputs) {

				const outputItem = this.itemMap[output.id]
				if (!outputItem) return -1

				if (outputItem.count + (output.count * count) >
					(this.maxCapacities[output.id] ?? outputItem.stack ?? Infinity)) return -1
			}

			if (manual.inputs) {
				for (const input of manual.inputs) {
					const inputItem = this.itemMap[input.id]
					if (!inputItem || inputItem.count < input.count * count) return -2
				}
			}

			return 0
		},

		manualStart(manual: Manual, count: number = 1) {

			if (this.canManualStart(manual, count) !== 0) return

			if (manual.inputs) {
				for (const input of manual.inputs) {
					const inputItem = this.itemMap[input.id]
					if (inputItem) inputItem.count -= input.count * count
				}
			}

			manual.isProcessing = true
			manual.processCount = count
			manual.remainingSeconds = manual.seconds * count
		},

		canManualCancel(manual: Manual): number {

			if (!manual.isProcessing) return -1

			return 0
		},

		manualCancel(manual: Manual) {

			if (this.canManualCancel(manual) !== 0) return

			if (manual.inputs) {
				for (const input of manual.inputs) {
					const inputItem = this.itemMap[input.id]
					if (inputItem) inputItem.count += input.count * manual.processCount
				}
			}

			manual.isProcessing = false
			manual.processCount = 0
			manual.remainingSeconds = 0
		},

		// Storage actions

		canAssignStorageStorer(storage: Storage, count: number = 1): number {

			if (!Number.isFinite(count) || count < 1) return -1
			if ((this.availableCounts[storage.storerId] ?? 0) < count) return -1

			return 0
		},

		assignStorageStorer(storage: Storage, count: number = 1): void {

			if (this.canAssignStorageStorer(storage, count) !== 0) return

			storage.assignedCount += count
			
			this.updateAvailableCounts()
			this.updateMaxCapacities()
		},

		canUnassignStorageStorer(storage: Storage, count: number = 1): number {

			if (!Number.isFinite(count) || count < 1) return -1
			if (storage.assignedCount < count) return -1

			const item = this.itemMap[storage.itemId]
			if (!item) return -1

			const remainingCapacity = (this.maxCapacities[storage.itemId] ?? 0) -
				(storage.stock * count)
			if (remainingCapacity < item.count) return -2

			return 0
		},

		unassignStorageStorer(storage: Storage, count: number = 1): void {

			if (this.canUnassignStorageStorer(storage, count) !== 0) return

			storage.assignedCount -= count

			this.updateAvailableCounts()
			this.updateMaxCapacities()
		},
		
		// Victory actions

		victoryDelete(index: number) { this.victories.splice(index, 1) },
	}
})
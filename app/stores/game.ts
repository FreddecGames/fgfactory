// ./app/stores/game.ts

import { defineStore } from 'pinia'

const LOCAL_DATA_NAME = 'fgfactory_save'

const AVAILABLE_SCENARIOS = [

	{ id: 'satisfactory', name: 'scenarios.satisfactory' },
]

interface Victory {

	date: string
	scenarioId: string
	totalPlayTime: number
}

interface Item {

	id: string
	type: string
	reqs?: { id: string, count: number }[]
	group: string
	stack: number
	count: number
	costs?: { id: string, count: number }[]
	prodCounts: number[]
	prodSelectedCount: number
	linkCounts: number[]
	linkSelectedCount: number
	manualCounts: number[]
	manualSelectedCount: number
	storageCounts: number[]
	storageSelectedCount: number
}

interface Prod {

	id: string
	inputs?: { id: string, count: number }[]
	outputs: { id: string, count: number }[]
	machineId: string
	seconds: number
	assignedCount: number
	isProcessing: boolean
	processCount: number
	remainingSeconds: number
}

interface Link {

	id: string
	sourceId: string
	destId: string
	prodId: string
	conveyorId: string
	capacity: number
	seconds: number
	assignedCount: number
	isProcessing: boolean
	processCount: number
	remainingSeconds: number
	max: number
	count: number
}

interface Manual {

	id: string
	inputs?: { id: string, count: number }[]
	outputs: { id: string, count: number }[]
	seconds: number
	isProcessing: boolean
	processCount: number
	remainingSeconds: number
}

interface Storage {

	id: string
	slots: number
	itemId: string
	storerId: string
	assignedCount: number
}

export const useGameStore = defineStore('game', {

	state: () => ({

		isInfoModalOpen: false,
		isOptionsModalOpen: false,
		isVictoryModalOpen: false,
		isScenariosModalOpen: false,

		lastSaveDate: 0,
		saveIntervalId: null as ReturnType<typeof setInterval> | null,
		
		customGameName : null as string | null,

		victories: [] as Victory[],

		hasWon: false,
		isPaused: false,
		isRefreshing: false,
		totalPlayTime: 0,
		currentScenarioId: AVAILABLE_SCENARIOS[0]?.id as string | null,

		winConditions: null as Record<string, number> | null,

		items: [] as Item[],
		prods: [] as Prod[],
		links: [] as Link[],
		manuals: [] as Manual[],
		storages: [] as Storage[],

		itemMap: {} as Record<string, Item>,
		linkMap: {} as Record<string, Item>,

		prodRates: {} as Record<string, number>,
		maxCapacities: {} as Record<string, number>,
		availableCounts: {} as Record<string, number>,

		unlockedItemIds: [] as string[],
		unlockedProdIds: [] as string[],
		unlockedLinkIds: [] as string[],
		unlockedManualIds: [] as string[],
		unlockedStorageIds: [] as string[],

		// Displaying
		
		selectedItem: null as Item | null,

		menuMissionOpen: false,
		menuItemOpen: false,
		menuMachineOpen: false,
	}),

	getters: {

		scenarios: () => AVAILABLE_SCENARIOS,

		itemImgs: (state) => {

			const imgs: Record<string, string> = {}

			for (const item of state.items)
				imgs[item.id] = `/fgfactory/scenarios/${state.currentScenarioId}/img/${item.id}.png`

			return imgs
		},

		itemNames: (state) => {

			const names: Record<string, string> = {}

			for (const item of state.items)
				names[item.id] = `items.${item.id}`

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

				lastSaveDate: this.lastSaveDate,

				customGameName: this.customGameName,

				victories: this.victories.map(v => ({
					date: v.date,
					scenarioId: v.scenarioId,
					totalPlayTime: v.totalPlayTime,
				})),

				hasWon: this.hasWon,
				isPaused: this.isPaused,
				totalPlayTime: this.totalPlayTime,
				currentScenarioId: this.currentScenarioId,

				items: this.items.filter(i => this.unlockedItemIds.includes(i.id)).map(i => ({
					id: i.id,
					count: i.count,
					prodSelectedCount: i.prodSelectedCount,
					linkSelectedCount: i.linkSelectedCount,
					manualSelectedCount: i.manualSelectedCount,
					storageSelectedCount: i.storageSelectedCount,
				})),

				manuals: this.manuals.filter(m => m.isProcessing).map(m => ({
					id: m.id, 
					processCount: m.processCount || 0,
					remainingSeconds: m.remainingSeconds || 0,
				})),

				prods: this.prods.filter(p => p.assignedCount > 0).map(p => ({
					id: p.id, 
					assignedCount: p.assignedCount || 0,
					isProcessing: p.isProcessing,
					processCount: p.processCount || 0,
					remainingSeconds: p.remainingSeconds || 0,
				})),

				links: this.links.filter(l => l.assignedCount > 0).map(l => ({
					id: l.id,
					count: l.count,
					assignedCount: l.assignedCount || 0,
					isProcessing: l.isProcessing,
					processCount: l.processCount || 0,
					remainingSeconds: l.remainingSeconds || 0,
				})),

				storages: this.storages.filter(s => s.assignedCount > 0).map(s => ({
					id: s.id, 
					assignedCount: s.assignedCount || 0,
				})),

				unlockedItemIds: this.unlockedItemIds,

				selectedItemId: this.selectedItem?.id,
			}

			return this.encryptData(localData)
		},

		saveLocalData() {

			if (!import.meta.client) return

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

		wipeLocalData() {

			if (!import.meta.client) return

			this.isRefreshing = true
			this.stopAutoSave()

			localStorage.removeItem(LOCAL_DATA_NAME)

			window.location.assign('/fgfactory/')
		},
		
		resetLocalData() {

			this.lastSaveDate = 0
			
			this.hasWon = false
			this.isPaused = false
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

		async importLocalData(data: string): Promise<boolean> {

			if (!data || data.trim() === '') return false
			if (!import.meta.client) return false

			this.isRefreshing = true
			this.stopAutoSave()

			localStorage.setItem(LOCAL_DATA_NAME, data)

			window.location.assign('/fgfactory/')

			return true
		},

		async loadLocalData() {

			if (!import.meta.client) return

			let decryptedLocalData: any = null
			const rawLocalData = localStorage.getItem(LOCAL_DATA_NAME)
			if (rawLocalData) decryptedLocalData = this.decryptData(rawLocalData)
			
			// Scenario

			if (decryptedLocalData && decryptedLocalData.currentScenarioId !== undefined)
				this.currentScenarioId = decryptedLocalData.currentScenarioId

			if (!AVAILABLE_SCENARIOS.some(s => s.id === this.currentScenarioId))
				this.currentScenarioId = AVAILABLE_SCENARIOS[0]?.id ?? null
			
			const scenarioResponse = await fetch(`/fgfactory/scenarios/${this.currentScenarioId}/data.json`)
			if (!scenarioResponse.ok)
				throw new Error(`Failed to load scenario data: ${scenarioResponse.status} ${scenarioResponse.statusText}`)

			const scenarioData = await scenarioResponse.json()
			if (!scenarioData || !Array.isArray(scenarioData.items) || !Array.isArray(scenarioData.recipes))
				throw new Error(`Invalid scenario data: ${this.currentScenarioId}`)

			// Win conditions

			this.winConditions = scenarioData && scenarioData.winConditions ? scenarioData.winConditions : null	
			
			// Items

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
					type: itemData.type,
					reqs: itemReqs,
					group: itemData.group,
					stack: itemData.stack || Infinity,
					count: itemData.initialCount || 0,
					costs: itemCosts,
					prodCounts: [1, 5, 10],
					prodSelectedCount: 1,
					linkCounts: [1, 5, 10],
					linkSelectedCount: 1,
					manualCounts: [1, 5, 10],
					manualSelectedCount: 1,
					storageCounts: [1, 5, 10],
					storageSelectedCount: 1,
				}

				this.items.push(newItem)

				if (itemData.storers && itemData.storers.length > 0) {
					itemData.storers.forEach((storerId: string) => {

						const storerData = scenarioData.items.find(candidate => candidate.id === storerId)

						const newStorage: Storage = {

							id: `${itemData.id}_${storerId}`,
							slots: Number(storerData.slots) || 0,
							itemId: itemData.id,
							storerId: storerId,
							assignedCount: 0,
						}

						this.storages.push(newStorage)
					})
				}
			})

			this.itemMap = {}
			this.items.forEach(item => { this.itemMap[item.id] = item })

			this.selectedItem = this.items[0] ?? null

			// Recipes

			this.prods = []
			this.links = []
			this.manuals = []

			scenarioData.recipes.forEach((recipeData: any) => {
				recipeData.machines.forEach((machineId: string) => {

					if (machineId === 'manual') {

						const manualOutputs = Object.entries(recipeData.outputs).map(([id, count]) =>
							({ id, count: Number(count) }))

						let manualInputs: { id: string, count: number }[] | undefined = undefined
						if (recipeData.inputs) manualInputs = Object.entries(recipeData.inputs).map(([id, count]) =>
							({ id, count: Number(count) }))

						const newManual: Manual = {

							id: `${recipeData.id}_manual`,
							inputs: manualInputs,
							outputs: manualOutputs,
							seconds: Number(recipeData.seconds) || 0,
							isProcessing: false,
							processCount: 0,
							remainingSeconds: 0,
						}

						this.manuals.push(newManual)
					}
					else {

						const machineData = scenarioData.items.find((candidate: any) => candidate.id === machineId)

						const coeff = Number(machineData.coeff) || 1
						const seconds = Number(recipeData.seconds) || 0

						const prodOutputs = Object.entries(recipeData.outputs).map(([id, count]) =>
							({ id, count: Number(count) }))

						const prodInputs = [
							...(recipeData.inputs
								? Object.entries(recipeData.inputs).map(([id, count]) =>
									({ id, count: Number(count) }))
								: []),
							...(machineData.energy
								? Object.entries(machineData.energy).map(([id, count]) => ({ id, count: Number(count) }))
								: []),
						]

						const newProd: Prod = {

							id: `${recipeData.id}_${machineId}`,
							inputs: prodInputs.length > 0 ? prodInputs : undefined,
							outputs: prodOutputs,
							machineId: machineId,
							seconds: seconds / coeff,
							assignedCount: 0,
							isProcessing: false,
							processCount: 0,
							remainingSeconds: 0,
						}

						this.prods.push(newProd)

						if (prodInputs.length > 0) {
							for (const input of prodInputs) {

								const inputData = scenarioData.items.find((candidate: any) => candidate.id === input.id)
								if (inputData.conveyors && inputData.conveyors.length > 0) {
									inputData.conveyors.forEach((conveyorId: string) => {

										const conveyorData = scenarioData.items.find(candidate => candidate.id === conveyorId)

										for (const output of prodOutputs) {

											const newLink: Link = {

												id: `${input.id}_${newProd.id}`,
												sourceId: input.id,
												destId: output.id,
												prodId: newProd.id,
												conveyorId: conveyorId,
												capacity: conveyorData.capacity,
												seconds: Number(conveyorData.seconds) || 0,
												assignedCount: 0,
												isProcessing: false,
												processCount: 0,
												remainingSeconds: 0,
												max: inputData.stack,
												count: 0,
											}

											this.links.push(newLink)
										}
									})
								}
							}
						}
					}
				})
			})

			this.linkMap = {}
			this.links.forEach(link => { this.linkMap[link.id] = link })

			// Saved data

			if (decryptedLocalData) {
				
				console.log(decryptedLocalData)

				if (decryptedLocalData.lastSaveDate !== undefined) this.lastSaveDate = decryptedLocalData.lastSaveDate
				if (decryptedLocalData.customGameName !== undefined) this.customGameName = decryptedLocalData.customGameName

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

				if (decryptedLocalData.hasWon !== undefined) this.hasWon = decryptedLocalData.hasWon
				if (decryptedLocalData.isPaused !== undefined) this.isPaused = decryptedLocalData.isPaused
				if (decryptedLocalData.totalPlayTime !== undefined) this.totalPlayTime = decryptedLocalData.totalPlayTime

				if (decryptedLocalData.items) {
					decryptedLocalData.items.forEach((savedItem: any) => {
						const item = this.items.find(i => i.id === savedItem.id)
						if (item) {
							item.count = savedItem.count ?? 0
							item.prodSelectedCount = savedItem.prodSelectedCount ?? 1
							item.linkSelectedCount = savedItem.linkSelectedCount ?? 1
							item.manualSelectedCount = savedItem.manualSelectedCount ?? 1
							item.storageSelectedCount = savedItem.storageSelectedCount ?? 1
						}
					})
				}

				if (decryptedLocalData.prods) {
					decryptedLocalData.prods.forEach((savedProd: any) => {
						const prod = this.prods.find(s => s.id === savedProd.id)
						if (prod) {							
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
							link.assignedCount = savedLink.assignedCount || 0
							link.isProcessing = savedLink.isProcessing || false
							link.processCount = savedLink.processCount || 0
							link.remainingSeconds = savedLink.remainingSeconds || 0
						}
					})
				}

				if (decryptedLocalData.manuals) {
					decryptedLocalData.manuals.forEach((savedManual: any) => {
						const manual = this.manuals.find(s => s.id === savedManual.id)
						if (manual) {							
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
							storage.assignedCount = savedStorage.assignedCount ?? 0
						}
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
				if (Array.isArray(decryptedLocalData.unlockedProdIds)) {
					this.unlockedProdIds = decryptedLocalData.unlockedProdIds.filter((id: unknown): id is string =>
						typeof id === 'string' && this.prods.some(prod => prod.id === id))
				}
				if (Array.isArray(decryptedLocalData.unlockedLinkIds)) {
					this.unlockedLinkIds = decryptedLocalData.unlockedLinkIds.filter((id: unknown): id is string =>
						typeof id === 'string' && this.links.some(link => link.id === id))
				}
				if (Array.isArray(decryptedLocalData.unlockedManualIds)) {
					this.unlockedManualIds = decryptedLocalData.unlockedManualIds.filter((id: unknown): id is string =>
						typeof id === 'string' && this.manuals.some(manual => manual.id === id))
				}
				if (Array.isArray(decryptedLocalData.unlockedStorageIds)) {
					this.unlockedStorageIds = decryptedLocalData.unlockedStorageIds.filter((id: unknown): id is string =>
						typeof id === 'string' && this.storages.some(storage => storage.id === id))
				}

				if (typeof decryptedLocalData.selectedItemId === 'string') {
					this.selectedItem = this.itemMap[decryptedLocalData.selectedItemId] ?? this.items[0] ?? null
				}
			}

			// Update state

			this.updateProdRates()
			this.updateMaxCapacities()
			this.updateAvailableCounts()

			this.checkForNewUnlocks()

			// Offline gains

			if (this.lastSaveDate > 0) this.processOfflineProgress()
		},

		// Game tick

		togglePause() { this.isPaused = !this.isPaused },

		processOfflineProgress() {

			const now = Date.now()
			let offlineSeconds = Math.max(0, (now - this.lastSaveDate) / 1000)
			offlineSeconds = Math.min(offlineSeconds, 43200)

			if (offlineSeconds <= 0) return

			const tickSeconds = 2
			while (offlineSeconds > 0) {

				const currentTick = Math.min(offlineSeconds, tickSeconds)
				this.processGameTick(currentTick)
				offlineSeconds -= currentTick
			}

			this.lastSaveDate = now
		},

		processGameTick(deltaSeconds: number) {

			if (this.isPaused) return

			if (!this.hasWon) this.totalPlayTime += deltaSeconds

			const itemCounts: Record<string, number> = {}
			this.items.forEach(item => { itemCounts[item.id] = item.count })

			// Manuals

			this.manuals.filter(candidate => candidate.isProcessing).forEach(manual => {

				manual.remainingSeconds -= deltaSeconds
				if (manual.remainingSeconds <= 0) {

					for (const output of manual.outputs) {
						itemCounts[output.id] = Math.min(
							itemCounts[output.id] + output.count * manual.processCount,
							this.maxCapacities[output.id] ?? this.itemMap[output.id].stack,
						)
					}

					manual.isProcessing = false
					manual.processCount = 0
					manual.remainingSeconds = 0

					this.checkForNewUnlocks()
					this.updateAvailableCounts()
				}
			})

			// Links

			this.links.filter(link => link.assignedCount > 0).forEach(link => {

				if (!link.isProcessing) {

					let processCount = Math.min(Math.floor(itemCounts[link.sourceId] / link.capacity), link.assignedCount)

					if (processCount > 0) {
						processCount = Math.min(Math.floor((link.max - link.count) / link.capacity), processCount)
						if (processCount <= 0 && link.count < link.max) processCount = 1
					}

					if (processCount > 0) {

						itemCounts[link.sourceId] -= link.capacity * processCount

						link.isProcessing = true
						link.processCount = processCount
						link.remainingSeconds = link.seconds
					}
					else {

						link.isProcessing = false
						link.processCount = 0
						link.remainingSeconds = 0
					}
				}

				if (link.isProcessing) {

					link.remainingSeconds -= deltaSeconds
					if (link.remainingSeconds <= 0) {

						link.count += link.capacity * link.processCount
						if (link.count > link.max) link.count = link.max

						link.isProcessing = false
						link.processCount = 0
						link.remainingSeconds = 0
					}
				}
			})

			// Prods

			this.prods.filter(prod => prod.assignedCount > 0).forEach(prod => {

				if (!prod.isProcessing) {

					let processCount = prod.assignedCount

					if (prod.inputs) {
						for (const input of prod.inputs) {
							const link = this.linkMap[input.id + '_' + prod.id]
							processCount = Math.min(Math.floor(link.count / input.count), processCount)
						}
					}

					if (processCount > 0) {
						for (const output of prod.outputs) {
							processCount = Math.min(Math.floor((this.maxCapacities[output.id] - this.itemMap[output.id].count) / output.count), processCount)
							if (processCount <= 0 && this.itemMap[output.id].count < this.maxCapacities[output.id]) processCount = 1
						}
					}

					if (processCount > 0) {

						if (prod.inputs) {
							for (const input of prod.inputs) {
								const link = this.linkMap[input.id + '_' + prod.id]
								link.count -= input.count * processCount
							}
						}

						prod.isProcessing = true
						prod.processCount = processCount
						prod.remainingSeconds = prod.seconds
					}
					else {

						prod.isProcessing = false
						prod.processCount = 0
						prod.remainingSeconds = 0
					}
				}

				if (prod.isProcessing) {

					prod.remainingSeconds -= deltaSeconds
					if (prod.remainingSeconds <= 0) {

						for (const output of prod.outputs) {
							
							itemCounts[output.id] += output.count * prod.processCount
							if (itemCounts[output.id] > this.maxCapacities[output.id]) itemCounts[output.id] = this.maxCapacities[output.id]
						}

						prod.isProcessing = false
						prod.processCount = 0
						prod.remainingSeconds = 0
					}
				}
			})

			this.items.forEach(item => {
				if (item.count !== itemCounts[item.id])
					item.count = itemCounts[item.id]
			})

			// Victory

			this.checkForVictory()
		},

		// Scenario actions
		
		resetCurrentScenario() {

			if (!import.meta.client) return

			this.isRefreshing = true
			this.stopAutoSave()

			this.resetLocalData()

			const data = this.getEncryptedData()
			localStorage.setItem(LOCAL_DATA_NAME, data)

			window.location.assign('/fgfactory/')
		},

		async switchScenario(newScenarioId: string) {

			if (!import.meta.client) return

			this.isRefreshing = true
			this.stopAutoSave()

			this.resetLocalData()
			
			this.currentScenarioId = newScenarioId

			const encryptedString = this.getEncryptedData()
			localStorage.setItem(LOCAL_DATA_NAME, encryptedString)

			window.location.assign('/fgfactory/')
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
				rates[link.sourceId] = (rates[link.sourceId] ?? 0) - (link.capacity / link.seconds * link.assignedCount)
			}

			this.prodRates = rates
		},

		updateMaxCapacities(): void {

			const maxs: Record<string, number> = {}

			for (const item of this.items)
				maxs[item.id] = item.stack

			for (const storage of this.storages) {
				if (storage.assignedCount < 1) continue
				maxs[storage.itemId] = (maxs[storage.itemId] ?? 0) + storage.slots * storage.assignedCount * this.itemMap[storage.itemId].stack
			}

			this.maxCapacities = maxs
		},

		updateAvailableCounts(): void {

			const counts: Record<string, number> = {}

			for (const item of this.items) {
				if (item.type === 'machine' || item.type === 'conveyor' || item.type === 'storer')
					counts[item.id] = item.count
			}

			for (const prod of this.prods) {
				
				if (prod.assignedCount < 1)
					continue

				if (counts[prod.machineId] === undefined) counts[prod.machineId] = this.itemMap[prod.machineId]?.count ?? 0
				counts[prod.machineId] = (counts[prod.machineId] ?? 0) - prod.assignedCount
			}

			for (const link of this.links) {
				
				if (link.assignedCount < 1)
					continue

				if (counts[link.conveyorId] === undefined) counts[link.conveyorId] = this.itemMap[link.conveyorId]?.count ?? 0
				counts[link.conveyorId] = (counts[link.conveyorId] ?? 0) - link.assignedCount
			}

			for (const storage of this.storages) {

				if (storage.assignedCount < 1)
					continue

				if (counts[storage.storerId] === undefined) counts[storage.storerId] = this.itemMap[storage.storerId]?.count ?? 0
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

				if (!this.unlockedItemIds.includes(link.conveyorId)) requirementsMet = false
				if (!this.unlockedItemIds.includes(link.sourceId)) requirementsMet = false
				if (!this.unlockedProdIds.includes(link.prodId)) requirementsMet = false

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
		
		// Victory actions

		victoryDelete(index: number) { this.victories.splice(index, 1) },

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
			if (this.availableCounts[prod.machineId] < count) return -2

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

		canAssignLinkConveyor(link: Link, count: number): number {

			if (!Number.isFinite(count) || count < 1) return -1
			if (this.availableCounts[link.conveyorId] < count) return -2

			return 0
		},

		assignLinkConveyor(link: Link, count: number = 1): void {

			if (this.canAssignLinkConveyor(link, count) !== 0) return

			link.assignedCount += count

			this.updateAvailableCounts()
			this.updateProdRates()
		},

		canUnassignLinkConveyor(link: Link, count: number = 1): number {
			
			if (!Number.isFinite(count) || count < 1) return -1
			if (link.assignedCount < count) return -2

			return 0
		},

		unassignLinkConveyor(link: Link, count: number = 1): void {

			if (this.canUnassignLinkConveyor(link, count) !== 0) return

			link.assignedCount -= count

			this.updateAvailableCounts()
			this.updateProdRates()
		},

		// Manual actions

		canManualStart(manual: Manual, count: number = 1): number {

			if (manual.isProcessing) return -3
			if (!Number.isFinite(count) || count < 1) return -1

			for (const output of manual.outputs) {
				const outputItem = this.itemMap[output.id]
				if (!outputItem || outputItem.count + (output.count * count) >
					(this.maxCapacities[output.id] ?? outputItem.stack)) return -1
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

			const remainingCapacity = this.maxCapacities[storage.itemId] - (storage.slots * this.itemMap[storage.itemId].stack * count)
			if (remainingCapacity < (this.itemMap[storage.itemId]?.count ?? 0)) return -2

			return 0
		},

		unassignStorageStorer(storage: Storage, count: number = 1): void {

			if (this.canUnassignStorageStorer(storage, count) !== 0) return

			storage.assignedCount -= count

			this.updateAvailableCounts()
			this.updateMaxCapacities()
		},

		// Displaying

		selectItem(itemId: string): void {

			this.selectedItem = this.itemMap[itemId] ?? this.items[0] ?? null
			
			this.menuMissionOpen = false
			this.menuItemOpen = false
			this.menuMachineOpen = false
		},
	}
})
export default defineAppConfig({
	ui: {
		colors: {
      		primary: 'amber',
      		neutral: 'zinc',
		},
		modal: {
			slots: {
				header: 'px-3 py-2 sm:p-3 flex items-center justify-between gap-2',
				body: 'flex-1 p-3 sm:p-3 flex flex-col space-y-6',
			},
			compoundVariants: [
				{ class: { overlay: 'grid place-items-center p-3 sm:py-3' }, },
			],
		},
		alert: {
			slots: {
				root: 'relative overflow-hidden w-full rounded-lg p-2.5 flex gap-2.5',
				icon: 'shrink-0 size-4',
				description: 'font-medium text-xs opacity-90',
			},
		},
		input: {
			variants: {
				size: {
					sm: {
						base: 'px-2.5 py-1.5 text-xs gap-1.5',
					},
				},
			},
		},
		textarea: {
			variants: {
				size: {
					sm: {
						base: 'px-2.5 py-1.5 text-xs gap-1.5',
					},
				},
			},
		},
		badge:{
			variants: {
				size: {
					sm: {
						base: 'gap-1.5',
					},
				},
			},
		},
		avatar: {
			slots: {
				root: 'rounded-none',
			},
			variants: {
				color: {
					neutral: {
						root: 'bg-transparent',
					},
				},
			},
		},
		separator: {
			variants: {
				color: {
					neutral: {
						border: 'border-accented'
					},
				},
			},
		},
		popover: {
			slots: {
				content: 'ring-accented',
			},
		},
	}
})
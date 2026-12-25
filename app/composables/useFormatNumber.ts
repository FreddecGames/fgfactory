const formatters = new Map<string, Map<string, Intl.NumberFormat>>()

export const useFormatNumber = () => {

	const { locale } = useI18n()

	const formatNumber = (value: number | null | undefined, maxDecimals = 2): string => {

		if (value === null || value === undefined || isNaN(value)) {
			return ''
		}

		let localeFormatters = formatters.get(locale.value)
		if (!localeFormatters) {
			localeFormatters = new Map<string, Intl.NumberFormat>()
			formatters.set(locale.value, localeFormatters)
		}

		const minimumFractionDigits = 0
		const maximumFractionDigits = maxDecimals
		const formatterKey = `${minimumFractionDigits}:${maximumFractionDigits}`

		let formatter = localeFormatters.get(formatterKey)
		if (!formatter) {
			formatter = new Intl.NumberFormat(locale.value, {
				minimumFractionDigits,
				maximumFractionDigits,
				notation: 'compact'
			})
			localeFormatters.set(formatterKey, formatter)
		}

		return formatter.format(value)
	}

	return { formatNumber }
}

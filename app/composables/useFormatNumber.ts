const formatters = new Map<string, Map<number, Intl.NumberFormat>>()

export const useFormatNumber = () => {

	const { locale } = useI18n()

	const formatNumber = (value: number | null | undefined, maxDecimals = 2): string => {

		if (value === null || value === undefined || isNaN(value)) {
			return ''
		}

		let localeFormatters = formatters.get(locale.value)
		if (!localeFormatters) {
			localeFormatters = new Map<number, Intl.NumberFormat>()
			formatters.set(locale.value, localeFormatters)
		}

		let formatter = localeFormatters.get(maxDecimals)
		if (!formatter) {
			formatter = new Intl.NumberFormat(locale.value, {
				minimumFractionDigits: 0,
				maximumFractionDigits: maxDecimals,
				notation: 'compact'
			})
			localeFormatters.set(maxDecimals, formatter)
		}

		return formatter.format(value)
	}

	return { formatNumber }
}

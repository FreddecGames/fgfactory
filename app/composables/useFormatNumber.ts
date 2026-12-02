export const useFormatNumber = () => {

	const { locale } = useI18n()

	const formatNumber = (value: number | null | undefined, maxDecimals = 2): string => {

		if (value === null || value === undefined || isNaN(value)) {
			return ''
		}

		return new Intl.NumberFormat(locale.value, {
			minimumFractionDigits: 0,
			maximumFractionDigits: maxDecimals
		}).format(value)
	}

	return { formatNumber }
}

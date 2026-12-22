export const useFormatTime = () => {

	const formatTime = (seconds: number | null | undefined): string => {

		if (seconds === null || seconds === undefined || isNaN(seconds)) {
			return '00:00:00'
		}

		const hours = Math.floor(seconds / 3600)
		const minutes = Math.floor((seconds % 3600) / 60)
		const secs = Math.floor(seconds % 60)

		return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
	}

	return { formatTime }
}
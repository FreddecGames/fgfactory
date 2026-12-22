export const withAppBase = (baseURL: string, path: string): string => {
	
	const normalizedBaseURL = baseURL.endsWith('/') ? baseURL : `${baseURL}/`
	return `${normalizedBaseURL}${path.replace(/^\/+/, '')}`
}

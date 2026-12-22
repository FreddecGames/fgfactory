import { withAppBase } from '~/utils/appPath'

export const useAppPath = () => {
	
	const { app: { baseURL } } = useRuntimeConfig()
	return (path: string) => withAppBase(baseURL, path)
}

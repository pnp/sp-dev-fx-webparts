export interface IHttpRequester {
  get<T>(url: string, signal?: AbortSignal): Promise<T>;
}

export interface IArmRequester extends IHttpRequester {
  post<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T>;
}

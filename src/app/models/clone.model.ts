export interface CloneRequest {
  oldId: number;
  newId: number;
  typeId: number;
  checked: number;
}

export interface CloneResponse {
  data?: string;
  errors?: {
    error?: {
      errorMessage?: string;
    };
  };
}


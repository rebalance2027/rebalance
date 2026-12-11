type ToastFn = (options: any) => void;

export const toastValidationErrors = (toast: ToastFn, items: string[], title = 'Please review the form') => {
  if (!items.length) return;
  toast({
    title,
    variant: 'error',
    items,
  });
};

export const toastApiError = (toast: ToastFn, description: string, title = 'Something went wrong') => {
  toast({
    title,
    description,
    variant: 'error',
  });
};

export const toastSuccess = (toast: ToastFn, description: string, title = 'Done') => {
  toast({
    title,
    description,
  });
};

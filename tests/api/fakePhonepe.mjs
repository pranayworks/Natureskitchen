export const phonepeConfigured = () => false;
export const createPayment = async () => { throw new Error("not used"); };
export const getPaymentStatus = async () => ({ state: "PENDING", amountPaise: 0 });
export const verifyWebhookAuth = () => false;

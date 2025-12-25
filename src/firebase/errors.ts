export type SecurityRuleContext = {
    path: string;
    operation: 'get' | 'list' | 'create' | 'update' | 'delete';
    requestResourceData?: any;
};

export class FirestorePermissionError extends Error {
    constructor(public context: SecurityRuleContext) {
        super(`Firestore Permission Denied: The following request was denied by security rules: ${JSON.stringify(context, null, 2)}`);
        this.name = 'FirestorePermissionError';
        // This is important for extending built-in Error classes
        Object.setPrototypeOf(this, FirestorePermissionError.prototype);
    }
}

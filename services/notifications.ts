export const requestNotificationPermission = async (): Promise<boolean> => {
    if (!("Notification" in window)) {
        console.warn("This browser does not support desktop notification");
        return false;
    }

    if (Notification.permission === "granted") {
        return true;
    }

    if (Notification.permission !== "denied") {
        const permission = await Notification.requestPermission();
        return permission === "granted";
    }

    return false;
};

export const sendLocalNotification = (title: string, body: string) => {
    if (Notification.permission === "granted") {
        new Notification(title, {
            body,
            icon: '/vite.svg', // Fallback icon
            // You can add more options like tag, data, etc.
        });
    }
};

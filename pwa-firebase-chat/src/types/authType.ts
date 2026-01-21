export type AuthState = {
    token: string | null;
    refresh_token: string;
    user: any;
}

export type RegisterType = {
    email: string;
    fullname: string;
    password: string;
    role: string;
};
export type RegisterRes = {
    data: {
        success: boolean;
        message: string;
        // data: {
        //     user: User
        // };
    };
    success: boolean;
};
export type Login = {
    email: string;
    password: string;
}

export type LoginRes = {
    access_token: string
    user: any,
    refresh_token: string;
}
export type LoginResponse = {
    data: {
        success: boolean;
        message: string;
        data: {
            token: string;
            user: User
        };
    };
    success: boolean;
};


export type User =
    {
        id: number;
        email: string;
        createdAt: string;
        updatedAt: string;
        resetToken: string | null;
        resetTokenExpiry: string | null;
        active: boolean;
        address: string | null;
        avatarUrl: string | null;
        experience: number;
        fullname: string;
        role: string;
        specialization: string | null;
        phone: string | null;
        healthRecords: any[]; // Adjust based on the actual structure of health records
    }

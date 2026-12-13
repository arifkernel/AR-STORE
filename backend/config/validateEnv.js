
const validateEnv = () => {
    const errors = [];

    // ========================================
    // REQUIRED ENVIRONMENT VARIABLES
    // ========================================

    const requiredVariables = [
        "MONGO_URI",
        "JWT_SECRET",
        "CLOUDINARY_CLOUD_NAME",
        "CLOUDINARY_API_KEY",
        "CLOUDINARY_API_SECRET"
    ];

    for (const variable of requiredVariables) {
        const value = process.env[variable];

        if (
            typeof value !== "string" ||
            !value.trim() ||
            value.startsWith("your_")
        ) {
            errors.push(
                `${variable} is missing or not configured`
            );
        }
    }

    // ========================================
    // NODE ENVIRONMENT VALIDATION
    // ========================================

    const environment =
        process.env.NODE_ENV || "development";

    const allowedEnvironments = [
        "development",
        "production",
        "test"
    ];

    if (!allowedEnvironments.includes(environment)) {
        errors.push(
            "NODE_ENV must be development, production or test"
        );
    }

    const isProduction =
        environment === "production";

    // ========================================
    // PORT VALIDATION
    // ========================================

    const port = process.env.PORT || "5000";

    if (
        !/^\d+$/.test(port) ||
        !Number.isInteger(Number(port)) ||
        Number(port) < 1 ||
        Number(port) > 65535
    ) {
        errors.push(
            "PORT must be a valid port number"
        );
    }

    // ========================================
    // MONGODB URI VALIDATION
    // ========================================

    const mongoUri = process.env.MONGO_URI;

    if (
        mongoUri &&
        !/^mongodb(\+srv)?:\/\//.test(mongoUri)
    ) {
        errors.push(
            "MONGO_URI must be a valid MongoDB connection string"
        );
    }

    // ========================================
    // JWT SECRET VALIDATION
    // ========================================

    const jwtSecret = process.env.JWT_SECRET;

    if (jwtSecret) {
        if (
            Buffer.byteLength(jwtSecret, "utf8") < 64
        ) {
            errors.push(
                "JWT_SECRET must contain at least 64 bytes"
            );
        }

        if (
            /password|changeme|your_secret|your_secure|example/i
                .test(jwtSecret)
        ) {
            errors.push(
                "JWT_SECRET contains an insecure placeholder"
            );
        }

        if (
            new Set(jwtSecret).size < 10
        ) {
            errors.push(
                "JWT_SECRET appears insufficiently random"
            );
        }
    }

    // ========================================
    // FRONTEND URL VALIDATION
    // ========================================

    const clientUrl = process.env.CLIENT_URL;

    if (isProduction && !clientUrl?.trim()) {
        errors.push(
            "CLIENT_URL is required in production"
        );
    }

    if (clientUrl) {
        const origins = clientUrl
            .split(",")
            .map(origin => origin.trim())
            .filter(Boolean);

        if (origins.length === 0) {
            errors.push(
                "CLIENT_URL must contain a valid origin"
            );
        }

        for (const origin of origins) {
            try {
                const url = new URL(origin);

                if (
                    !["http:", "https:"]
                        .includes(url.protocol)
                ) {
                    errors.push(
                        "CLIENT_URL must use HTTP or HTTPS"
                    );
                }

                if (origin !== url.origin) {
                    errors.push(
                        "CLIENT_URL must contain origins without paths, credentials or trailing slashes"
                    );
                }

                if (
                    isProduction &&
                    url.protocol !== "https:"
                ) {
                    errors.push(
                        "Production CLIENT_URL must use HTTPS"
                    );
                }

                if (
                    isProduction &&
                    [
                        "localhost",
                        "127.0.0.1",
                        "[::1]",
                        "0.0.0.0"
                    ].includes(url.hostname)
                ) {
                    errors.push(
                        "Production CLIENT_URL cannot use localhost"
                    );
                }

            } catch {
                errors.push(
                    "CLIENT_URL contains an invalid URL"
                );
            }
        }
    }

    // ========================================
    // CLOUDINARY VALIDATION
    // ========================================

    const cloudName =
        process.env.CLOUDINARY_CLOUD_NAME;

    if (
        cloudName &&
        !/^[a-zA-Z0-9_-]+$/.test(cloudName)
    ) {
        errors.push(
            "CLOUDINARY_CLOUD_NAME is invalid"
        );
    }

    const cloudApiKey =
        process.env.CLOUDINARY_API_KEY;

    if (
        cloudApiKey &&
        !/^\d+$/.test(cloudApiKey)
    ) {
        errors.push(
            "CLOUDINARY_API_KEY must contain digits only"
        );
    }

    // ========================================
    // VALIDATION RESULT
    // ========================================

    if (errors.length > 0) {
        console.error(
            "\n===================================="
        );

        console.error(
            "ENVIRONMENT VALIDATION FAILED"
        );

        console.error(
            "===================================="
        );

        for (const error of errors) {
            console.error(`- ${error}`);
        }

        console.error(
            "\nPlease check your environment configuration."
        );

        const validationError = new Error(
            "Invalid environment configuration"
        );

        validationError.name =
            "EnvironmentValidationError";

        throw validationError;
    }

    console.log(
        "Environment configuration validated successfully."
    );

    return true;
};

module.exports = validateEnv;

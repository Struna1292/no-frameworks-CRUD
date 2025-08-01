export function validateUsername(username, errors) {
    if (!username) {
        errors.push("Username is required!");
        return false;
    }

    if (username.length < 3) {
        errors.push("User name must be atleast 3 characters!");
        return false;
    }

    for (let i = 0; i < username.length; i++) {
        if (!(username[i] >= 'a' && username[i] <= 'z' || 
            username[i] >= 'A' && username[i] <= 'Z' ||
            username[i] >= '0' && username[i] <= '9')) {

            errors.push("User name can contain only english letters and numbers!");
            return false;
        }
    }

    return true;
}

export function validatePhoneNumber(phoneNumber, errors) {
    if (!phoneNumber) {
        errors.push("Phone number is required!");
        return false;
    }

    let number = "";
    for (let i = 0; i < phoneNumber.length; i++) {
        if (phoneNumber[i] >= '0' && phoneNumber[i] <= '9' ) {
            number += phoneNumber[i];
        }
        else {
            errors.push("Phone number can contain only digits!");
            return false;
        }
    }

    if (number.length != 9) {
        errors.push("Phone number must be 9 digits!");
        return false;
    }

    return true;
}

export function validatePassword(password, confirmPassword, errors) {
    if (!password) {
        errors.push("Password is required!");
        return false;
    }

    if (!confirmPassword) {
        errors.push("Confirm password is required!");
        return false;
    }

    let isValid = true;

    if (password.length < 8) {
        errors.push("Password must be atleast 8 characters!");
        isValid = false;
    }

    let containsUppercase = false;
    let containsLowercase = false;
    let containsDigit = false;
    let containsSpecialCharacter = false;

    for (let i = 0; i < password.length; i++) {
        if (password[i] >= 'A' && password[i] <= 'Z') {
            containsUppercase = true;
        }
        else if (password[i] >= 'a' && password[i] <= 'z') {
            containsLowercase = true;
        }
        else if (password[i] >= '0' && password[i] <= '9') {
            containsDigit = true;
        }
        else {
            containsSpecialCharacter = true;
        }
    }

    if (!containsUppercase) {
        errors.push("Password must contain atleast 1 uppercase character!");
        isValid = false;
    }

    if (!containsLowercase) {
        errors.push("Password must contain atleast 1 lowercase character!");
        isValid = false;
    }

    if (!containsSpecialCharacter) {
        errors.push("Password must contain atleast 1 special character!");
        isValid = false;
    }

    if (!containsDigit) {
        errors.push("Password must contain atleast 1 digit!");
        isValid = false;
    }

    if (password != confirmPassword) {
        errors.push("Both passwords must be the same!");
        isValid = false;
    }

    return isValid;
}
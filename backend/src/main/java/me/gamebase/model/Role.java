package me.gamebase.model;

// Rôle d'un compte. Mêmes valeurs que la contrainte chk_users_role de la base.
// Un enum plutôt qu'une String : le compilateur refuse une faute de frappe comme "ADMN".
public enum Role {
    USER,
    ADMIN
}

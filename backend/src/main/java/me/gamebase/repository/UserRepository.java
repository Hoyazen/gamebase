package me.gamebase.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.User;

// Accès à la table "users". Requêtes écrites par Spring Data à partir du nom des méthodes :
// l'email reçu est toujours passé en paramètre, jamais collé dans le SQL.
public interface UserRepository extends JpaRepository<User, Long> {

    // SELECT ... FROM users WHERE email = ?  (l'email est déjà en minuscules)
    Optional<User> findByEmail(String email);

    // SELECT ... WHERE email = ? : vrai ou faux, sans charger le compte
    boolean existsByEmail(String email);

    // SELECT ... WHERE upper(username) = upper(?) : "Bob" est pris si "bob" existe
    boolean existsByUsernameIgnoreCase(String username);
}

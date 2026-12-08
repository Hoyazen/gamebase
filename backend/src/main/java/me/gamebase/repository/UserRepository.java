package me.gamebase.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.User;

public interface UserRepository extends JpaRepository<User, Long> {

    // l'email est déjà en minuscules
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    // "Bob" est pris si "bob" existe
    boolean existsByUsernameIgnoreCase(String username);
}

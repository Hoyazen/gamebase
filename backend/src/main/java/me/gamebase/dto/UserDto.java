package me.gamebase.dto;

import java.time.Instant;

import me.gamebase.model.User;

// Ni id, ni hash, ni token_version.
public record UserDto(String username, String email, String role, Instant createdAt) {

    public static UserDto from(User user) {
        return new UserDto(user.getUsername(), user.getEmail(), user.getRole().name(), user.getCreatedAt());
    }
}

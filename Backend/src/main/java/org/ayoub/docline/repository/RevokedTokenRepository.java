package org.ayoub.docline.repository;

import java.time.Instant;
import org.ayoub.docline.model.entity.RevokedToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface RevokedTokenRepository extends JpaRepository<RevokedToken, String> {
    @Modifying
    @Query(value = """
            INSERT INTO revoked_tokens (fingerprint, expires_at)
            VALUES (:fingerprint, :expiresAt)
            ON CONFLICT (fingerprint) DO NOTHING
            """, nativeQuery = true)
    void revoke(@Param("fingerprint") String fingerprint, @Param("expiresAt") Instant expiresAt);

    @Modifying
    @Query("DELETE FROM RevokedToken token WHERE token.expiresAt <= :now")
    void deleteExpired(@Param("now") Instant now);
}

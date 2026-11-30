package org.ayoub.docline;

import java.util.UUID;
import org.ayoub.docline.config.security.JwtService;
import org.ayoub.docline.model.entity.Patient;
import org.ayoub.docline.repository.PatientRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AuthSecurityTest {
    @Autowired private MockMvc mvc;
    @Autowired private JwtService jwtService;
    @Autowired private PatientRepository patients;

    @Test
    void publicRegistrationCannotCreateAnAdmin() throws Exception {
        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Test","email":"admin-test@example.test",
                                 "password":"test-password","role":"ROLE_ADMIN"}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void logoutRevokesOnlyThePresentedTokenAndSuspensionBlocksOtherTokens() throws Exception {
        Patient patient = new Patient();
        patient.setName("Security test");
        patient.setEmail(UUID.randomUUID() + "@example.test");
        patient.setPassword("unused");
        patient = patients.save(patient);

        try {
            String first = "Bearer " + jwtService.generateToken(patient.getEmail());
            String second = "Bearer " + jwtService.generateToken(patient.getEmail());
            mvc.perform(get("/api/auth/me").header("Authorization", first)).andExpect(status().isOk());
            mvc.perform(post("/api/auth/logout").header("Authorization", first)).andExpect(status().isOk());
            mvc.perform(get("/api/auth/me").header("Authorization", first)).andExpect(status().isUnauthorized());
            mvc.perform(get("/api/auth/me").header("Authorization", second)).andExpect(status().isOk());

            patient.setIsSuspended(true);
            patients.save(patient);
            mvc.perform(get("/api/auth/me").header("Authorization", second)).andExpect(status().isUnauthorized());
        } finally {
            patients.delete(patient);
        }
    }
}

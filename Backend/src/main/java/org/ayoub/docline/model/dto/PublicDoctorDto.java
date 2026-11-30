package org.ayoub.docline.model.dto;

import org.ayoub.docline.model.entity.Doctor;
import java.math.BigDecimal;

public record PublicDoctorDto(Integer id, String name, String lastName, String profilePic,
                              String speciality, String city, BigDecimal fees, String status,
                              String bio, Integer experience, String officeAddress) {
    public static PublicDoctorDto from(Doctor doctor) {
        return new PublicDoctorDto(doctor.getId(), doctor.getName(), doctor.getLastName(),
                doctor.getProfilePic(), doctor.getSpeciality() == null ? null : doctor.getSpeciality().getSpecialiteName(),
                doctor.getCity() == null ? null : doctor.getCity().getCityName(), doctor.getFees(),
                doctor.getStatus().name(), doctor.getBio(), doctor.getExperience(), doctor.getOfficeAddress());
    }
}

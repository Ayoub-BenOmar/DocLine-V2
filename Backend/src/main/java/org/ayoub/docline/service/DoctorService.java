package org.ayoub.docline.service;

import org.ayoub.docline.model.dto.AppointmentResponseDto;
import org.ayoub.docline.model.dto.DoctorProfileDto;
import org.ayoub.docline.model.dto.MedicalReportDto;
import org.ayoub.docline.model.dto.UnavailabilityDto;
import org.ayoub.docline.model.entity.Unavailability;

import java.util.List;
import org.springframework.web.multipart.MultipartFile;

public interface DoctorService {
    Unavailability addUnavailability(UnavailabilityDto unavailabilityDto, String doctorEmail);
    List<Unavailability> getMyUnavailabilities(String doctorEmail);
    DoctorProfileDto updateProfile(DoctorProfileDto profileDto, String doctorEmail);
    DoctorProfileDto getProfile(String doctorEmail);
    DoctorProfileDto uploadPhoto(MultipartFile file, String doctorEmail);
    List<AppointmentResponseDto> getMyAppointments(String doctorEmail);
    AppointmentResponseDto completeAppointment(Integer appointmentId, MedicalReportDto reportDto, String doctorEmail);
}

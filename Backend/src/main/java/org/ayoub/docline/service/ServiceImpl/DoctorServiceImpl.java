package org.ayoub.docline.service.ServiceImpl;

import lombok.RequiredArgsConstructor;
import org.ayoub.docline.model.dto.AppointmentResponseDto;
import org.ayoub.docline.model.dto.DoctorProfileDto;
import org.ayoub.docline.model.dto.MedicalReportDto;
import org.ayoub.docline.model.dto.UnavailabilityDto;
import org.ayoub.docline.model.entity.Appointment;
import org.ayoub.docline.model.entity.Doctor;
import org.ayoub.docline.model.entity.Patient;
import org.ayoub.docline.model.entity.Unavailability;
import org.ayoub.docline.model.entity.City;
import org.ayoub.docline.model.enums.AppointmentStatus;
import org.ayoub.docline.repository.AppointmentRepository;
import org.ayoub.docline.repository.CityRepository;
import org.ayoub.docline.repository.DoctorRepository;
import org.ayoub.docline.repository.PatientRepository;
import org.ayoub.docline.repository.UnavailabilityRepository;
import org.ayoub.docline.service.DoctorService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.ayoub.docline.service.DoctorPhotoStorage;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DoctorServiceImpl implements DoctorService {

    private final DoctorRepository doctorRepository;
    private final UnavailabilityRepository unavailabilityRepository;
    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final CityRepository cityRepository;
    private final DoctorPhotoStorage photoStorage;

    @Override
    @Transactional
    public Unavailability addUnavailability(UnavailabilityDto unavailabilityDto, String doctorEmail) {
        Doctor doctor = doctorRepository.findByEmail(doctorEmail)
                .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));

        doctorRepository.lockSchedule(doctor.getId())
                .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));

        LocalDate today = LocalDate.now();
        LocalDate startDate = unavailabilityDto.getStartDate();
        LocalDate endDate = unavailabilityDto.getEndDate();

        if (startDate == null || endDate == null) {
            throw new IllegalArgumentException("Start and end dates are required");
        }
        if (startDate.isBefore(today)) {
            throw new IllegalArgumentException("Start date cannot be in the past");
        }

        if (endDate.isBefore(startDate)) {
            throw new IllegalArgumentException("End date cannot be before start date");
        }

        LocalDateTime rangeStart = startDate.atStartOfDay();
        LocalDateTime rangeEnd = endDate.atTime(java.time.LocalTime.MAX);

        List<Appointment> existingAppointments = appointmentRepository
                .findByDoctorIdAndDateTimeBetween(doctor.getId(), rangeStart, rangeEnd)
                .stream()
                .filter(apt -> apt.getStatus() == AppointmentStatus.PENDING || apt.getStatus() == AppointmentStatus.CONFIRMED)
                .toList();

        if (!existingAppointments.isEmpty()) {
            throw new IllegalArgumentException("Cannot set unavailability: You have " + existingAppointments.size() + " scheduled appointment(s) in this date range");
        }

        Unavailability unavailability = Unavailability.builder()
                .doctor(doctor)
                .startDate(startDate)
                .endDate(endDate)
                .reason(unavailabilityDto.getReason())
                .build();

        return unavailabilityRepository.save(unavailability);
    }

    @Override
    public List<Unavailability> getMyUnavailabilities(String doctorEmail) {
        Doctor doctor = doctorRepository.findByEmail(doctorEmail)
                .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));
        return unavailabilityRepository.findByDoctorId(doctor.getId());
    }

    @Override
    public DoctorProfileDto updateProfile(DoctorProfileDto profileDto, String doctorEmail) {
        Doctor doctor = doctorRepository.findByEmail(doctorEmail)
                .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));

        if (profileDto.getName() != null) doctor.setName(profileDto.getName());
        if (profileDto.getLastName() != null) doctor.setLastName(profileDto.getLastName());
        if (profileDto.getPhone() != null) doctor.setPhone(profileDto.getPhone());
        if (profileDto.getBio() != null) doctor.setBio(profileDto.getBio());
        if (profileDto.getOfficeAddress() != null) doctor.setOfficeAddress(profileDto.getOfficeAddress());
        if (profileDto.getFees() != null) doctor.setFees(profileDto.getFees());
        if (profileDto.getExperience() != null) doctor.setExperience(profileDto.getExperience());

        if (profileDto.getCityId() != null) {
            City city = cityRepository.findById(profileDto.getCityId())
                    .orElseThrow(() -> new IllegalArgumentException("City not found"));
            doctor.setCity(city);
        }

        doctorRepository.save(doctor);
        return getProfile(doctorEmail);
    }

    @Override
    public DoctorProfileDto uploadPhoto(MultipartFile file, String doctorEmail) {
        Doctor doctor = doctorRepository.findByEmail(doctorEmail)
                .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));
        String previous = doctor.getProfilePic();
        String photoUrl = photoStorage.save(file);
        try {
            doctor.setProfilePic(photoUrl);
            doctorRepository.save(doctor);
        } catch (RuntimeException failure) {
            photoStorage.delete(photoUrl);
            throw failure;
        }
        photoStorage.delete(previous);
        return getProfile(doctorEmail);
    }

    @Override
    public DoctorProfileDto getProfile(String doctorEmail) {
        Doctor doctor = doctorRepository.findByEmail(doctorEmail)
                .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));

        return DoctorProfileDto.builder()
                .name(doctor.getName())
                .lastName(doctor.getLastName())
                .email(doctor.getEmail())
                .phone(doctor.getPhone())
                .profilePic(doctor.getProfilePic())
                .bio(doctor.getBio())
                .fees(doctor.getFees())
                .officeAddress(doctor.getOfficeAddress())
                .experience(doctor.getExperience())
                .cityId(doctor.getCity() != null ? doctor.getCity().getId() : null)
                .specialityId(doctor.getSpeciality() != null ? doctor.getSpeciality().getId() : null)
                .build();
    }

    @Override
    public List<AppointmentResponseDto> getMyAppointments(String doctorEmail) {
        Doctor doctor = doctorRepository.findByEmail(doctorEmail)
                .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));

        return appointmentRepository.findByDoctorId(doctor.getId()).stream()
                .map(this::mapToAppointmentDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public AppointmentResponseDto completeAppointment(Integer appointmentId, MedicalReportDto reportDto, String doctorEmail) {
        Doctor doctor = doctorRepository.findByEmail(doctorEmail)
                .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));

        Appointment appointment = appointmentRepository.findForUpdate(appointmentId)
                .orElseThrow(() -> new IllegalArgumentException("Appointment not found"));

        if (!appointment.getDoctor().getId().equals(doctor.getId())) {
            throw new SecurityException("This appointment does not belong to you");
        }

        if (appointment.getStatus() != AppointmentStatus.PENDING && appointment.getStatus() != AppointmentStatus.CONFIRMED) {
            throw new IllegalStateException("Only scheduled appointments can be completed");
        }
        if (appointment.getDateTime() == null) {
            throw new IllegalStateException("Appointment has no scheduled time");
        }
        if (appointment.getDateTime().isAfter(LocalDateTime.now())) {
            throw new IllegalStateException("Cannot complete a future appointment");
        }

        appointment.setStatus(AppointmentStatus.COMPLETED);
        appointment.setDoctorNote(reportDto.getDoctorNote());
        appointment.setMedicalReportDate(LocalDateTime.now());
        Appointment savedAppointment = appointmentRepository.save(appointment);

        Patient patient = appointment.getPatient();
        if (reportDto.getBloodType() != null && !reportDto.getBloodType().isEmpty()) {
            try {
                patient.setBloodType(org.ayoub.docline.model.enums.BloodType.valueOf(reportDto.getBloodType()));
            } catch (IllegalArgumentException e) {
            }
        }
        if (reportDto.getPastIllnesses() != null) patient.setPastIllnesses(reportDto.getPastIllnesses());
        if (reportDto.getSurgeries() != null) patient.setSurgeries(reportDto.getSurgeries());
        if (reportDto.getAllergies() != null) patient.setAllergies(reportDto.getAllergies());
        if (reportDto.getChronic() != null) patient.setChronic(reportDto.getChronic());

        patientRepository.save(patient);

        return mapToAppointmentDto(savedAppointment);
    }

    private AppointmentResponseDto mapToAppointmentDto(Appointment appointment) {
        return AppointmentResponseDto.builder()
                .id(appointment.getId())
                .dateTime(appointment.getDateTime())
                .status(appointment.getStatus())
                .reason(appointment.getReason())
                .doctorId(appointment.getDoctor().getId())
                .doctorName(appointment.getDoctor().getFullName())
                .doctorSpeciality(appointment.getDoctor().getSpeciality() != null ? appointment.getDoctor().getSpeciality().getSpecialiteName() : null)
                .patientId(appointment.getPatient().getId())
                .patientName(appointment.getPatient().getFullName())
                .patientBloodType(appointment.getPatient().getBloodType() != null ? appointment.getPatient().getBloodType().name() : null)
                .patientPastIllnesses(appointment.getPatient().getPastIllnesses())
                .patientSurgeries(appointment.getPatient().getSurgeries())
                .patientAllergies(appointment.getPatient().getAllergies())
                .patientChronic(appointment.getPatient().getChronic())
                .doctorNote(appointment.getDoctorNote())
                .medicalReportDate(appointment.getMedicalReportDate())
                .build();
    }
}

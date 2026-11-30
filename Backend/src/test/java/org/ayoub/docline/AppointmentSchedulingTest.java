package org.ayoub.docline;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.ayoub.docline.model.dto.AppointmentRequestDto;
import org.ayoub.docline.model.dto.MedicalReportDto;
import org.ayoub.docline.model.enums.AppointmentStatus;
import org.ayoub.docline.service.DoctorService;
import org.ayoub.docline.model.entity.Doctor;
import org.ayoub.docline.model.entity.Patient;
import org.ayoub.docline.model.enums.UserStatus;
import org.ayoub.docline.repository.AppointmentRepository;
import org.ayoub.docline.repository.DoctorRepository;
import org.ayoub.docline.repository.PatientRepository;
import org.ayoub.docline.service.PatientService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest
class AppointmentSchedulingTest {
    @Autowired private PatientService scheduling;
    @Autowired private DoctorService doctorService;
    @Autowired private AppointmentRepository appointments;
    @Autowired private DoctorRepository doctors;
    @Autowired private PatientRepository patients;

    @Test
    void rejectsOffGridBookingAndSerializesCompetingRequests() throws Exception {
        Doctor doctor = new Doctor();
        doctor.setName("Scheduling test doctor");
        doctor.setEmail(UUID.randomUUID() + "@example.test");
        doctor.setPassword("unused");
        doctor.setStatus(UserStatus.ACTIVE);
        doctor.setIsActivated(true);
        Integer doctorId = doctors.save(doctor).getId();

        Patient patient = new Patient();
        patient.setName("Scheduling test patient");
        patient.setEmail(UUID.randomUUID() + "@example.test");
        patient.setPassword("unused");
        Integer patientId = patients.save(patient).getId();

        var workers = Executors.newFixedThreadPool(2);
        try {
            LocalDate date = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.MONDAY));
            var offGrid = new AppointmentRequestDto(doctorId, date.atTime(9, 15), "Off grid");
            assertThrows(IllegalArgumentException.class, () -> scheduling.bookAppointment(offGrid, patient.getEmail()));

            var slot = new AppointmentRequestDto(doctorId, date.atTime(9, 0), "Same slot");
            var ready = new CountDownLatch(2);
            Callable<Integer> book = () -> {
                ready.countDown();
                if (!ready.await(10, TimeUnit.SECONDS)) {
                    throw new AssertionError("Booking workers did not start");
                }
                try {
                    scheduling.bookAppointment(slot, patient.getEmail());
                    return 1;
                } catch (IllegalStateException conflict) {
                    assertEquals("Slot already taken", conflict.getMessage());
                    return 0;
                }
            };

            var first = workers.submit(book);
            var second = workers.submit(book);
            assertEquals(1, first.get(20, TimeUnit.SECONDS) + second.get(20, TimeUnit.SECONDS));
            var bookings = appointments.findByDoctorId(doctorId);
            assertEquals(1, bookings.size());
            Integer appointmentId = bookings.get(0).getId();
            scheduling.cancelAppointment(appointmentId, patient.getEmail());
            assertThrows(IllegalStateException.class,
                    () -> doctorService.completeAppointment(appointmentId, new MedicalReportDto(), doctor.getEmail()));
            assertEquals(AppointmentStatus.CANCELLED, appointments.findById(appointmentId).orElseThrow().getStatus());

            assertEquals(AppointmentStatus.PENDING, scheduling.bookAppointment(slot, patient.getEmail()).getStatus());
        } finally {
            workers.shutdownNow();
            appointments.deleteAll(appointments.findByDoctorId(doctorId));
            patients.deleteById(patientId);
            doctors.deleteById(doctorId);
        }
    }
}
